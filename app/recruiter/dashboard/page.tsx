import Link from "next/link";
import { DashboardShell } from "@/components/dashboard-shell";
import { requireRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function RecruiterDashboardPage() {
  const user = await requireRole(["RECRUITER"]);

  const recruiter = await prisma.recruiterProfile.findUnique({
    where: { userId: user.id },
    include: {
      jobs: {
        include: {
          _count: { select: { applications: true } },
        },
      },
    },
  });

  const totalJobs = recruiter?.jobs.length ?? 0;
  const totalApplicants =
    recruiter?.jobs.reduce((sum, job) => sum + job._count.applications, 0) ?? 0;

  return (
    <DashboardShell
      userName={user.name ?? "Recruiter"}
      userEmail={user.email ?? ""}
      role="RECRUITER"
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Recruiter Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            {recruiter?.companyName ?? "Company"} — Manage your campus openings and applicants.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Verification Status</p>
            <p className="mt-2 text-xl font-bold text-slate-900">
              {recruiter?.isVerified ? "Verified" : "Pending Verification"}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Published Jobs</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{totalJobs}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total Applicants</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{totalApplicants}</p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">Quick Actions</h2>
          <div className="mt-4 flex gap-3">
            <Link
              href="/recruiter/jobs"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Manage Job Postings
            </Link>
            <Link
              href="/recruiter/profile"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Company Profile
            </Link>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
