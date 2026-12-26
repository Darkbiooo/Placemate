import type { ApplicationStatus } from "@prisma/client";
import { Download } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import { PlacementInsightsPanel } from "@/components/admin/placement-insights-panel";
import { requireRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";

export const instant = false;

const STAGE_ORDER: ApplicationStatus[] = [
  "APPLIED",
  "SHORTLISTED",
  "INTERVIEW",
  "SELECTED",
  "REJECTED",
];

export default async function AdminReportsPage() {
  const user = await requireRole(["ADMIN"]);

  const [
    totalStudents,
    verifiedRecruiters,
    openJobs,
    stageGroups,
    studentsByDept,
    selectedApplications,
  ] = await Promise.all([
    prisma.studentProfile.count(),
    prisma.recruiterProfile.count({ where: { isVerified: true } }),
    prisma.job.count({ where: { status: "OPEN" } }),
    prisma.application.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    prisma.studentProfile.groupBy({
      by: ["department"],
      _count: { _all: true },
    }),
    prisma.application.findMany({
      where: { status: "SELECTED" },
      include: {
        student: { select: { id: true, department: true } },
        job: {
          include: {
            recruiter: { select: { companyName: true } },
          },
        },
      },
    }),
  ]);

  const stageCounts = new Map(stageGroups.map((g) => [g.status, g._count._all]));
  const totalApplications = Array.from(stageCounts.values()).reduce((a, b) => a + b, 0);
  const placedStudentIds = new Set(selectedApplications.map((a) => a.student.id));

  const selectedByDept = new Map<string, number>();
  const offersByCompany = new Map<string, number>();
  for (const app of selectedApplications) {
    selectedByDept.set(
      app.student.department,
      (selectedByDept.get(app.student.department) ?? 0) + 1,
    );
    offersByCompany.set(
      app.job.recruiter.companyName,
      (offersByCompany.get(app.job.recruiter.companyName) ?? 0) + 1,
    );
  }

  return (
    <DashboardShell
      userName={user.name ?? "Placement Officer"}
      userEmail={user.email ?? ""}
      role="ADMIN"
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Placement Reports</h1>
            <p className="mt-1 text-sm text-slate-600">
              Campus placement statistics, stage funnel, and exportable application records.
            </p>
          </div>
          <a
            href="/api/admin/reports/export"
            className="inline-flex w-fit items-center gap-2 rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
          >
            <Download className="h-4 w-4" />
            Export Applications CSV
          </a>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-5 shadow-sm">
            <p className="text-sm text-slate-500">Registered Students</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{totalStudents}</p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-5 shadow-sm">
            <p className="text-sm text-slate-500">Verified Recruiters</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{verifiedRecruiters}</p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-5 shadow-sm">
            <p className="text-sm text-slate-500">Open Jobs</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{openJobs}</p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-5 shadow-sm">
            <p className="text-sm text-slate-500">Placed Students</p>
            <p className="mt-2 text-2xl font-bold text-emerald-700">{placedStudentIds.size}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-6 shadow-sm">
            <h2 className="text-base font-semibold text-slate-900">
              Application Pipeline ({totalApplications} total)
            </h2>
            <div className="mt-4 space-y-3">
              {STAGE_ORDER.map((stage) => {
                const count = stageCounts.get(stage) ?? 0;
                const pct =
                  totalApplications > 0 ? Math.round((count / totalApplications) * 100) : 0;
                return (
                  <div key={stage}>
                    <div className="flex justify-between text-sm">
                      <span className="font-medium text-slate-700">{stage}</span>
                      <span className="text-slate-500">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="mt-1 h-2 w-full rounded-full bg-slate-100">
                      <div
                        className="h-2 rounded-full bg-teal-600"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-6 shadow-sm">
            <h2 className="text-base font-semibold text-slate-900">Department Summary</h2>
            <div className="mt-4 space-y-3">
              {studentsByDept.length === 0 ? (
                <p className="py-4 text-center text-sm text-slate-500">
                  No student profiles recorded yet.
                </p>
              ) : (
                studentsByDept.map((row) => {
                  const totalInDept = row._count._all;
                  const selectedInDept = selectedByDept.get(row.department) ?? 0;
                  const placementRate =
                    totalInDept > 0 ? Math.min(100, Math.round((selectedInDept / totalInDept) * 100)) : 0;

                  return (
                    <div key={row.department}>
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-slate-800">{row.department}</span>
                        <span className="text-xs text-slate-600">
                          <span className="font-semibold text-emerald-700">{selectedInDept}</span> /{" "}
                          {totalInDept} ({placementRate}%)
                        </span>
                      </div>
                      <div className="mt-1.5 h-2.5 w-full rounded-full bg-slate-100">
                        <div
                          className="h-2.5 rounded-full bg-emerald-600"
                          style={{ width: `${placementRate}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {offersByCompany.size > 0 && (
              <div className="mt-6 border-t border-slate-100 pt-4">
                <h3 className="text-sm font-semibold text-slate-900">Offers by Company</h3>
                <ul className="mt-2 space-y-1 text-sm text-slate-600">
                  {Array.from(offersByCompany.entries()).map(([company, count]) => (
                    <li key={company} className="flex justify-between">
                      <span>{company}</span>
                      <span className="font-medium text-slate-900">{count}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        <PlacementInsightsPanel />
      </div>
    </DashboardShell>
  );
}
