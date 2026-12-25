import { DashboardShell } from "@/components/dashboard-shell";
import { JobsBrowser, type JobBrowserItem } from "@/components/student/jobs-browser";
import { requireRole } from "@/lib/auth-helpers";
import { checkJobEligibility } from "@/lib/eligibility";
import { prisma } from "@/lib/prisma";
import { computeSkillMatch, readResumeText } from "@/lib/resume-matcher";

export const instant = false;

export default async function StudentJobsPage() {
  const user = await requireRole(["STUDENT"]);
  const now = new Date();

  const [student, openJobs] = await Promise.all([
    prisma.studentProfile.findUnique({
      where: { userId: user.id },
      include: {
        resumes: {
          orderBy: [{ isPrimary: "desc" }, { createdAt: "desc" }],
        },
        applications: {
          select: { jobId: true, status: true },
        },
      },
    }),
    prisma.job.findMany({
      where: {
        status: "OPEN",
        deadline: { gte: now },
      },
      include: {
        recruiter: {
          select: { companyName: true, isVerified: true },
        },
      },
      orderBy: { deadline: "asc" },
    }),
  ]);

  const applicationByJobId = new Map(
    (student?.applications ?? []).map((app) => [app.jobId, app.status]),
  );

  const primaryResumeText = await readResumeText(student?.resumes[0]?.storageKey);

  const jobItems: JobBrowserItem[] = openJobs.map((job) => {
    const eligibility = checkJobEligibility(student, job, now);
    const skillMatch = computeSkillMatch({
      requiredSkills: job.requiredSkills,
      studentSkills: student?.skills ?? [],
      resumeText: primaryResumeText,
    });

    return {
      id: job.id,
      title: job.title,
      description: job.description,
      location: job.location,
      jobType: job.jobType,
      compensation: job.compensation,
      deadline: job.deadline.toISOString(),
      minCgpa: Number(job.minCgpa.toString()),
      maxBacklogs: job.maxBacklogs,
      allowedBranches: job.allowedBranches,
      allowedYears: job.allowedYears,
      requiredSkills: job.requiredSkills,
      companyName: job.recruiter.companyName,
      isVerifiedCompany: job.recruiter.isVerified,
      eligible: eligibility.eligible,
      eligibilityReasons: eligibility.reasons,
      applicationStatus: applicationByJobId.get(job.id) ?? null,
      skillMatch,
    };
  });

  return (
    <DashboardShell
      userName={user.name ?? "Student"}
      userEmail={user.email ?? ""}
      role="STUDENT"
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Campus Job Opportunities</h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse active openings, check your eligibility, and submit applications.
          </p>
        </div>

        <JobsBrowser
          jobs={jobItems}
          resumes={(student?.resumes ?? []).map((r) => ({
            id: r.id,
            fileName: r.fileName,
            isPrimary: r.isPrimary,
          }))}
          hasProfile={Boolean(student)}
        />
      </div>
    </DashboardShell>
  );
}
