import { NextResponse, type NextRequest } from "next/server";
import { isFresh, readClaims } from "./lib/jwt";
import { canOpen, homeFor } from "./lib/roles";
import { refreshSession } from "./lib/server/backend";
import { ACCESS_COOKIE, clearSession, REFRESH_COOKIE, setSession, type Tokens } from "./lib/server/cookies";

/** Page routing by role, and token refresh before a page renders. Not the security boundary. */
export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  // The API rejected the cookie (revoked or blocked): drop it, or we would bounce back and forth.
  if (pathname === "/login" && searchParams.has("expired")) {
    const response = NextResponse.next();
    clearSession(response);
    return response;
  }

  let claims = readClaims(request.cookies.get(ACCESS_COOKIE)?.value);
  let renewed: Tokens | null = null;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;

  if (!isFresh(claims)) {
    claims = null;
    if (refreshToken) {
      try {
        renewed = await refreshSession(refreshToken, request.headers);
      } catch {
        return new NextResponse("The service is temporarily unavailable. Please reload.", { status: 503 });
      }
      if (renewed) {
        claims = readClaims(renewed.accessToken);
        // Let this same request's server components see the new tokens.
        request.cookies.set(ACCESS_COOKIE, renewed.accessToken);
        request.cookies.set(REFRESH_COOKIE, renewed.refreshToken);
      }
    }
  }

  const home = claims && homeFor(claims.role);
  let response: NextResponse;
  if (!home) {
    response = pathname === "/login" ? NextResponse.next() : NextResponse.redirect(new URL("/login", request.url));
    if (refreshToken) clearSession(response);
  } else if (canOpen(claims!.role, pathname)) {
    response = NextResponse.next({ request: { headers: request.headers } });
  } else {
    response = NextResponse.redirect(new URL(home, request.url));
  }
  if (renewed && home) setSession(response, renewed);
  return response;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
