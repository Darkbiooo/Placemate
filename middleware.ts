import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/auth.config";
import { getDashboardPathForRole } from "@/lib/roles";

const { auth } = NextAuth(authConfig);

const ROLE_ROUTE_PREFIXES = [
  { prefix: "/student", role: "STUDENT" },
  { prefix: "/recruiter", role: "RECRUITER" },
  { prefix: "/admin", role: "ADMIN" },
] as const;

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const user = req.auth?.user;

  if (user && (pathname === "/login" || pathname === "/register")) {
    return NextResponse.redirect(
      new URL(getDashboardPathForRole(user.role), req.url)
    );
  }

  for (const rule of ROLE_ROUTE_PREFIXES) {
    if (pathname.startsWith(rule.prefix)) {
      if (!user) {
        const loginUrl = new URL("/login", req.url);
        loginUrl.searchParams.set("callbackUrl", pathname);
        return NextResponse.redirect(loginUrl);
      }

      if (user.role !== rule.role) {
        return NextResponse.redirect(
          new URL(getDashboardPathForRole(user.role), req.url)
        );
      }
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/student/:path*", "/recruiter/:path*", "/admin/:path*", "/login", "/register"],
};
