import { DashboardShell } from "@/components/dashboard-shell";
import { JobsManager, type RecruiterJobItem } from "@/components/recruiter/jobs-manager";
import { requireRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function RecruiterJobsPage() {
  const user = await requireRole(["RECRUITER"]);

  const recruiter = await prisma.recruiterProfile.findUnique({
    where: { userId: user.id },
    include: {
      jobs: {
        include: {
          _count: { select: { applications: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  const jobItems: RecruiterJobItem[] = (recruiter?.jobs ?? []).map((job) => ({
    id: job.id,
    title: job.title,
    description: job.description,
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
      userName={user.name ?? "Recruiter"}
      userEmail={user.email ?? ""}
      role="RECRUITER"
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Job Postings</h1>
          <p className="mt-1 text-sm text-slate-600">
            Publish campus openings, set eligibility criteria, and review applicants.
          </p>
        </div>

        <JobsManager initialJobs={jobItems} hasProfile={Boolean(recruiter)} />
      </div>
    </DashboardShell>
  );
}
