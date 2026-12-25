import Link from "next/link";
import { DashboardShell } from "@/components/dashboard-shell";
import { requireRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function AdminDashboardPage() {
  const user = await requireRole(["ADMIN"]);

  const [
    studentCount,
    recruiterCount,
    jobCount,
    applicationCount,
    pendingJobsCount,
    unverifiedRecruitersCount,
  ] = await Promise.all([
    prisma.user.count({ where: { role: "STUDENT" } }),
    prisma.user.count({ where: { role: "RECRUITER" } }),
    prisma.job.count(),
    prisma.application.count(),
    prisma.job.count({ where: { status: "PENDING_APPROVAL" } }),
    prisma.recruiterProfile.count({ where: { isVerified: false } }),
  ]);

  return (
    <DashboardShell
      userName={user.name ?? "Placement Officer"}
      userEmail={user.email ?? ""}
      role="ADMIN"
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Placement Admin Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Overview of students, recruiters, placement drives, and applications.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-5 shadow-sm">
            <p className="text-sm text-slate-500">Students</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{studentCount}</p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-5 shadow-sm">
            <p className="text-sm text-slate-500">Recruiters</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{recruiterCount}</p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-5 shadow-sm">
            <p className="text-sm text-slate-500">Job Postings</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{jobCount}</p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-5 shadow-sm">
            <p className="text-sm text-slate-500">Applications</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{applicationCount}</p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">Administration</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/admin/users"
              className="rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
            >
              Manage Users
            </Link>
            <Link
              href="/admin/jobs"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Review Job Postings
            </Link>
            <Link
              href="/admin/reports"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              View Reports
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-5 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Jobs Pending Approval</p>
              <p className="mt-1 text-2xl font-bold text-amber-600">{pendingJobsCount}</p>
            </div>
            <Link
              href="/admin/jobs"
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              Review
            </Link>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-5 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Unverified Recruiters</p>
              <p className="mt-1 text-2xl font-bold text-amber-600">{unverifiedRecruitersCount}</p>
            </div>
            <Link
              href="/admin/users"
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              Verify
            </Link>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
