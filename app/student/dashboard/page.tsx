import Link from "next/link";
import { DashboardShell } from "@/components/dashboard-shell";
import { requireRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function StudentDashboardPage() {
  const user = await requireRole(["STUDENT"]);

  const student = await prisma.studentProfile.findUnique({
    where: { userId: user.id },
    include: {
      _count: {
        select: { applications: true, resumes: true },
      },
      applications: {
        take: 4,
        orderBy: { appliedAt: "desc" },
        include: {
          job: {
            select: {
              title: true,
              recruiter: { select: { companyName: true } },
            },
          },
        },
      },
    },
  });

  const openJobsCount = await prisma.job.count({
    where: { status: "OPEN", deadline: { gte: new Date() } },
  });

  return (
    <DashboardShell
      userName={user.name ?? "Student"}
      userEmail={user.email ?? ""}
      role="STUDENT"
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Student Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Welcome back, {user.name}. Track your profile, resumes, and active placement drives.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-5 shadow-sm">
            <p className="text-sm text-slate-500">Current CGPA</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {student ? student.cgpa.toString() : "—"}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-5 shadow-sm">
            <p className="text-sm text-slate-500">Active Open Jobs</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{openJobsCount}</p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-5 shadow-sm">
            <p className="text-sm text-slate-500">My Applications</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {student?._count.applications ?? 0}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">Academic Summary</h2>
          <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3 text-sm">
            <div>
              <dt className="text-slate-500">Roll Number</dt>
              <dd className="font-medium text-slate-900">{student?.rollNo ?? "Not set"}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Department</dt>
              <dd className="font-medium text-slate-900">{student?.department ?? "Not set"}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Uploaded Resumes</dt>
              <dd className="font-medium text-slate-900">{student?._count.resumes ?? 0}</dd>
            </div>
          </dl>
          <div className="mt-6 flex gap-3">
            <Link
              href="/student/jobs"
              className="rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
            >
              Browse Jobs
            </Link>
            <Link
              href="/student/profile"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Update Profile
            </Link>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Recent Applications</h2>
            <Link
              href="/student/applications"
              className="text-xs font-medium text-slate-600 hover:text-slate-900 underline"
            >
              View all
            </Link>
          </div>
          {!student || student.applications.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">
              No applications submitted yet. Browse open jobs to apply.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {student.applications.map((app) => (
                <li key={app.id} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                  <div>
                    <p className="font-medium text-slate-900">{app.job.title}</p>
                    <p className="text-xs text-slate-500">{app.job.recruiter.companyName}</p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                    {app.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
