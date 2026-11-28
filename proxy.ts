import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, readSession } from "@/lib/token";

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const userId = await readSession(request.cookies.get(SESSION_COOKIE)?.value);
  const authed = Boolean(userId);

  if (pathname.startsWith("/dashboard") || pathname.startsWith("/api/export")) {
    if (!authed) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      const login = new URL("/login", request.url);
      login.searchParams.set("next", `${pathname}${search}`);
      return NextResponse.redirect(login);
    }
  }

  if (pathname === "/login" && authed) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/api/export", "/login"],
};
