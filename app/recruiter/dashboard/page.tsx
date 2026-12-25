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

  const recentApplications = recruiter
    ? await prisma.application.findMany({
        where: { job: { recruiterId: recruiter.id } },
        take: 5,
        orderBy: { appliedAt: "desc" },
        include: {
          job: { select: { id: true, title: true } },
          student: {
            select: {
              user: { select: { name: true } },
              department: true,
            },
          },
        },
      })
    : [];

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
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-5 shadow-sm">
            <p className="text-sm text-slate-500">Verification Status</p>
            <p className="mt-2 text-xl font-bold text-slate-900">
              {recruiter?.isVerified ? "Verified" : "Pending Verification"}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-5 shadow-sm">
            <p className="text-sm text-slate-500">Published Jobs</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{totalJobs}</p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total Applicants</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{totalApplicants}</p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">Quick Actions</h2>
          <div className="mt-4 flex gap-3">
            <Link
              href="/recruiter/jobs"
              className="rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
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

        <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Recent Applicants</h2>
            <Link
              href="/recruiter/jobs"
              className="text-xs font-medium text-slate-600 hover:text-slate-900 underline"
            >
              Manage jobs
            </Link>
          </div>
          {recentApplications.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">
              No applicants yet. Publish a job opening to start receiving applications.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {recentApplications.map((app) => (
                <li key={app.id} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                  <div>
                    <p className="font-medium text-slate-900">{app.student.user.name}</p>
                    <p className="text-xs text-slate-500">
                      {app.job.title} · {app.student.department}
                    </p>
                  </div>
                  <Link
                    href={`/recruiter/jobs/${app.job.id}`}
                    className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                  >
                    {app.status}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
