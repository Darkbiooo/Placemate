import Link from "next/link";
import type { Role } from "@prisma/client";
import { Briefcase, LogOut, LayoutDashboard, UserCheck, Users, FileText } from "lucide-react";
import { signOut } from "@/auth";
import { MobileNav } from "@/components/mobile-nav";

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
}

const ROLE_NAV: Record<Role, NavItem[]> = {
  STUDENT: [
    { href: "/student/dashboard", label: "Dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
    { href: "/student/jobs", label: "Jobs", icon: <Briefcase className="h-4 w-4" /> },
    { href: "/student/applications", label: "Applications", icon: <FileText className="h-4 w-4" /> },
    { href: "/student/profile", label: "Profile", icon: <UserCheck className="h-4 w-4" /> },
  ],
  RECRUITER: [
    { href: "/recruiter/dashboard", label: "Dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
    { href: "/recruiter/jobs", label: "Job Postings", icon: <Briefcase className="h-4 w-4" /> },
    { href: "/recruiter/profile", label: "Company Profile", icon: <UserCheck className="h-4 w-4" /> },
  ],
  ADMIN: [
    { href: "/admin/dashboard", label: "Dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
    { href: "/admin/users", label: "Users", icon: <Users className="h-4 w-4" /> },
    { href: "/admin/jobs", label: "Job Moderation", icon: <Briefcase className="h-4 w-4" /> },
    { href: "/admin/reports", label: "Reports", icon: <FileText className="h-4 w-4" /> },
  ],
};

interface DashboardShellProps {
  userName: string;
  userEmail: string;
  role: Role;
  children: React.ReactNode;
}

export function DashboardShell({
  userName,
  userEmail,
  role,
  children,
}: DashboardShellProps) {
  const navItems = ROLE_NAV[role];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="relative mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 md:gap-6">
            <MobileNav
              items={navItems.map((item) => ({ href: item.href, label: item.label }))}
            />
            <Link href={navItems[0].href} className="flex items-center gap-2 font-semibold text-slate-900">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-sm font-bold text-white">
                P
              </span>
              <span>PlaceMate</span>
            </Link>
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                >
                  {item.icon}
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:block text-right">
              <p className="text-sm font-medium text-slate-900 leading-none">{userName}</p>
              <p className="text-xs text-slate-500 mt-1">
                {role} · {userEmail}
              </p>
            </div>
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/login" });
              }}
            >
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        {children}
      </main>
    </div>
  );
}
