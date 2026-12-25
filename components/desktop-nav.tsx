"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Briefcase, FileText, LayoutDashboard, UserCheck, Users } from "lucide-react";

export type NavIconKey = "dashboard" | "jobs" | "applications" | "profile" | "users" | "reports";

export interface NavLinkItem {
  href: string;
  label: string;
  icon: NavIconKey;
}

const ICONS: Record<NavIconKey, React.ReactNode> = {
  dashboard: <LayoutDashboard className="h-4 w-4" />,
  jobs: <Briefcase className="h-4 w-4" />,
  applications: <FileText className="h-4 w-4" />,
  profile: <UserCheck className="h-4 w-4" />,
  users: <Users className="h-4 w-4" />,
  reports: <FileText className="h-4 w-4" />,
};

export function isNavItemActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function DesktopNav({ items }: { items: NavLinkItem[] }) {
  const pathname = usePathname();

  return (
    <nav className="hidden md:flex items-center gap-1">
      {items.map((item) => {
        const active = isNavItemActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              active
                ? "bg-blue-900 text-white"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            {ICONS[item.icon]}
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
