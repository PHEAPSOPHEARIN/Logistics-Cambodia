import { NextResponse, type NextRequest } from "next/server";
import { homeFor } from "@/lib/roles";
import { backendFetch, type Session } from "@/lib/server/backend";
import { setSession } from "@/lib/server/cookies";
import { isSameOrigin } from "@/lib/server/same-origin";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ message: "Forbidden" }, { status: 403 });

  let response: Response;
  try {
    response = await backendFetch("/auth/login", request.headers, { method: "POST", body: await request.text() });
  } catch {
    return NextResponse.json({ message: "The API server is not responding." }, { status: 503 });
  }
  if (!response.ok) {
    return new NextResponse(await response.text(), {
      status: response.status,
      headers: { "content-type": "application/json" },
    });
  }

  const session: Session = await response.json();
  const home = homeFor(session.user.role);
  if (!home) {
    await backendFetch("/auth/logout", request.headers, {
      method: "POST",
      headers: { authorization: `Bearer ${session.accessToken}` },
    });
    return NextResponse.json({ message: "This account has no web dashboard. Use the mobile app." }, { status: 403 });
  }

  // Tokens go into httpOnly cookies only; the browser script never sees them.
  const result = NextResponse.json({ redirectTo: home });
  setSession(result, session);
  return result;
}
