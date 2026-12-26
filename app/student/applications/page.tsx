import Link from "next/link";
import type { ApplicationStatus } from "@prisma/client";
import { DashboardShell } from "@/components/dashboard-shell";
import { ApplicationStageStepper } from "@/components/student/application-stage-stepper";
import { InterviewPrepPanel } from "@/components/student/interview-prep-panel";
import { requireRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";

export const instant = false;

const STATUS_STYLES: Record<ApplicationStatus, string> = {
  APPLIED: "bg-slate-100 text-slate-700",
  SHORTLISTED: "bg-blue-50 text-blue-700",
  INTERVIEW: "bg-amber-50 text-amber-700",
  SELECTED: "bg-emerald-50 text-emerald-700",
  REJECTED: "bg-red-50 text-red-700",
};

export default async function StudentApplicationsPage() {
  const user = await requireRole(["STUDENT"]);

  const student = await prisma.studentProfile.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });

  const applications = student
    ? await prisma.application.findMany({
        where: { studentId: student.id },
        include: {
          job: {
            include: {
              recruiter: {
                select: { companyName: true },
              },
            },
          },
          resume: {
            select: { fileName: true, fileUrl: true },
          },
          statusHistory: {
            orderBy: { changedAt: "desc" },
          },
        },
        orderBy: { appliedAt: "desc" },
      })
    : [];

  return (
    <DashboardShell
      userName={user.name ?? "Student"}
      userEmail={user.email ?? ""}
      role="STUDENT"
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">My Applications</h1>
            <p className="mt-1 text-sm text-slate-600">
              Track your application progress and recruitment stage updates.
            </p>
          </div>
          <Link
            href="/student/jobs"
            className="w-fit rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
          >
            Browse Open Jobs
          </Link>
        </div>

        {applications.length === 0 ? (
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-10 text-center">
            <p className="text-sm text-slate-600">You haven&apos;t applied to any jobs yet.</p>
            <Link
              href="/student/jobs"
              className="mt-3 inline-block text-sm font-medium text-slate-900 underline"
            >
              Explore campus openings
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {applications.map((app) => (
              <div
                key={app.id}
                className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-6 shadow-sm"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">{app.job.title}</h2>
                    <p className="text-sm text-slate-600">
                      {app.job.recruiter.companyName} · {app.job.location} · {app.job.jobType}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Applied on {new Date(app.appliedAt).toLocaleDateString()}
                      {app.resume && (
                        <>
                          {" · Resume: "}
                          <a
                            href={app.resume.fileUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="underline hover:text-slate-800"
                          >
                            {app.resume.fileName}
                          </a>
                        </>
                      )}
                    </p>
                  </div>

                  <span
                    className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLES[app.status]}`}
                  >
                    {app.status}
                  </span>
                </div>

                {app.notes && (
                  <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                    <span className="font-medium text-slate-700">Your note:</span> {app.notes}
                  </p>
                )}

                <ApplicationStageStepper
                  status={app.status}
                  historyStatuses={app.statusHistory.map((h) => h.toStatus)}
                />

                {(app.status === "SHORTLISTED" || app.status === "INTERVIEW") && (
                  <InterviewPrepPanel applicationId={app.id} />
                )}

                {app.statusHistory.length > 0 && (
                  <div className="mt-4 border-t border-slate-100 pt-3">
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                      Status History
                    </p>
                    <ul className="mt-2 space-y-1.5">
                      {app.statusHistory.map((entry) => (
                        <li
                          key={entry.id}
                          className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600"
                        >
                          <span>
                            <span className="font-medium text-slate-800">{entry.toStatus}</span>
                            {entry.remarks ? ` — ${entry.remarks}` : ""}
                          </span>
                          <span className="text-slate-400">
                            {new Date(entry.changedAt).toLocaleString()}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
