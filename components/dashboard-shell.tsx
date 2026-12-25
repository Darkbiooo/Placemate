import Link from "next/link";
import type { Role } from "@prisma/client";
import { DesktopNav, type NavLinkItem } from "@/components/desktop-nav";
import { MobileNav } from "@/components/mobile-nav";
import { NotificationBell } from "@/components/notification-bell";
import { SignOutButton } from "@/components/sign-out-button";
import { ToastProvider } from "@/components/ui/toast-provider";

const ROLE_NAV: Record<Role, NavLinkItem[]> = {
  STUDENT: [
    { href: "/student/dashboard", label: "Dashboard", icon: "dashboard" },
    { href: "/student/jobs", label: "Jobs", icon: "jobs" },
    { href: "/student/applications", label: "Applications", icon: "applications" },
    { href: "/student/profile", label: "Profile", icon: "profile" },
  ],
  RECRUITER: [
    { href: "/recruiter/dashboard", label: "Dashboard", icon: "dashboard" },
    { href: "/recruiter/jobs", label: "Job Postings", icon: "jobs" },
    { href: "/recruiter/profile", label: "Company Profile", icon: "profile" },
  ],
  ADMIN: [
    { href: "/admin/dashboard", label: "Dashboard", icon: "dashboard" },
    { href: "/admin/users", label: "Users", icon: "users" },
    { href: "/admin/jobs", label: "Job Moderation", icon: "jobs" },
    { href: "/admin/reports", label: "Reports", icon: "reports" },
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
    <div className="min-h-screen bg-gradient-to-b from-blue-50/70 via-slate-50 to-slate-100 text-slate-900 flex flex-col">
      <header className="sticky top-0 z-20 bg-blue-50/40 backdrop-blur-md">
        <div className="relative mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 md:gap-6">
            <MobileNav
              items={navItems.map((item) => ({ href: item.href, label: item.label }))}
            />
            <Link href={navItems[0].href} className="flex items-center gap-2 font-semibold text-slate-900">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-900 text-sm font-bold text-white">
                P
              </span>
              <span>PlaceMate</span>
            </Link>
            <DesktopNav items={navItems} />
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <div className="hidden sm:block text-right">
              <p className="text-sm font-medium text-slate-900 leading-none">{userName}</p>
              <p className="text-xs text-slate-500 mt-1">
                {role} · {userEmail}
              </p>
            </div>
            <NotificationBell />
            <SignOutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <ToastProvider>{children}</ToastProvider>
      </main>
    </div>
  );
}
