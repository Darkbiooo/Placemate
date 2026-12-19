import { DashboardShell } from "@/components/dashboard-shell";
import { JobsModerator, type AdminJobItem } from "@/components/admin/jobs-moderator";
import { requireRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function AdminJobsPage() {
  const user = await requireRole(["ADMIN"]);

  const jobs = await prisma.job.findMany({
    include: {
      recruiter: {
        select: { companyName: true, isVerified: true },
      },
      _count: { select: { applications: true } },
    },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
  });

  const items: AdminJobItem[] = jobs.map((job) => ({
    id: job.id,
    title: job.title,
    description: job.description,
    companyName: job.recruiter.companyName,
    isVerifiedCompany: job.recruiter.isVerified,
    location: job.location,
    jobType: job.jobType,
    compensation: job.compensation,
    deadline: job.deadline.toISOString(),
    status: job.status,
    minCgpa: Number(job.minCgpa.toString()),
    maxBacklogs: job.maxBacklogs,
    allowedBranches: job.allowedBranches,
    allowedYears: job.allowedYears,
    requiredSkills: job.requiredSkills,
    applicantCount: job._count.applications,
  }));

  return (
    <DashboardShell
      userName={user.name ?? "Placement Officer"}
      userEmail={user.email ?? ""}
      role="ADMIN"
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Job Moderation</h1>
          <p className="mt-1 text-sm text-slate-600">
            Review, approve, close, or reject campus job postings.
          </p>
        </div>

        <JobsModerator initialJobs={items} />
      </div>
    </DashboardShell>
  );
}
