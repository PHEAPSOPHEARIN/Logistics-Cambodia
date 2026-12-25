import { NextResponse, type NextRequest } from "next/server";
import { backendFetch, refreshSession, type Session } from "@/lib/server/backend";
import { ACCESS_COOKIE, clearSession, REFRESH_COOKIE, setSession } from "@/lib/server/cookies";
import { isSameOrigin } from "@/lib/server/same-origin";

const SAFE_SEGMENT = /^[A-Za-z0-9_-]+$/;

/** Forwards browser calls to the API with the token from the cookie, refreshing once on 401. */
async function handle(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  // Auth endpoints return tokens, which must never reach browser script. Only /auth/me passes.
  const isAuth = path[0].toLowerCase() === "auth";
  if (!path.every((s) => SAFE_SEGMENT.test(s)) || (isAuth && path.join("/") !== "auth/me")) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }
  const isRead = request.method === "GET" || request.method === "HEAD";
  if (!isRead && !isSameOrigin(request)) return NextResponse.json({ message: "Forbidden" }, { status: 403 });

  // An empty body must stay absent: the API rejects "application/json" with nothing in it.
  const bytes = isRead ? undefined : await request.arrayBuffer();
  const body = bytes?.byteLength ? bytes : undefined;
  const contentType = body ? request.headers.get("content-type") : null;
  const send = (token: string | undefined) =>
    backendFetch(`/${path.join("/")}${request.nextUrl.search}`, request.headers, {
      method: request.method,
      body,
      headers: {
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...(contentType ? { "content-type": contentType } : {}),
      },
    });

  let upstream = await send(request.cookies.get(ACCESS_COOKIE)?.value);
  let renewed: Session | null = null;
  if (upstream.status === 401) {
    const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
    renewed = refreshToken ? await refreshSession(refreshToken, request.headers) : null;
    if (renewed) upstream = await send(renewed.accessToken);
  }

  const headers = new Headers();
  const upstreamType = upstream.headers.get("content-type");
  if (upstreamType) headers.set("content-type", upstreamType);
  const response = new NextResponse(upstream.body, { status: upstream.status, headers });
  if (upstream.status === 401) clearSession(response);
  else if (renewed) setSession(response, renewed);
  return response;
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
