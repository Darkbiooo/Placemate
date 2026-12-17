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
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Current CGPA</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {student ? student.cgpa.toString() : "—"}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Active Open Jobs</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{openJobsCount}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">My Applications</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {student?._count.applications ?? 0}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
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
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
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
      </div>
    </DashboardShell>
  );
}
