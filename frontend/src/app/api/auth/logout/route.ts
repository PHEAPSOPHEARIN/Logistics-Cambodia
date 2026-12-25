import { NextResponse, type NextRequest } from "next/server";
import { backendFetch, refreshSession } from "@/lib/server/backend";
import { ACCESS_COOKIE, clearSession, REFRESH_COOKIE } from "@/lib/server/cookies";
import { isSameOrigin } from "@/lib/server/same-origin";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ message: "Forbidden" }, { status: 403 });

  const revoke = (token: string) =>
    backendFetch("/auth/logout", request.headers, { method: "POST", headers: { authorization: `Bearer ${token}` } });

  try {
    const access = request.cookies.get(ACCESS_COOKIE)?.value;
    const revoked = access ? (await revoke(access)).ok : false;
    const refresh = request.cookies.get(REFRESH_COOKIE)?.value;
    // The access token may have expired while the tab sat open: renew it so the session can still be revoked.
    if (!revoked && refresh) {
      const session = await refreshSession(refresh, request.headers);
      if (session) await revoke(session.accessToken);
    }
  } catch {
    // Sign out locally even if the API is unreachable.
  }

  const response = new NextResponse(null, { status: 204 });
  clearSession(response);
  return response;
}
