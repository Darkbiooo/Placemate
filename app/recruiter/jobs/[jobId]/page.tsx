import Link from "next/link";
import { notFound } from "next/navigation";
import { DashboardShell } from "@/components/dashboard-shell";
import {
  ApplicantsManager,
  type ApplicantItem,
} from "@/components/recruiter/applicants-manager";
import { requireRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { computeSkillMatch, readResumeText } from "@/lib/resume-matcher";

export const instant = false;

export default async function RecruiterJobApplicantsPage(props: {
  params: Promise<{ jobId: string }>;
}) {
  const user = await requireRole(["RECRUITER"]);
  const { jobId } = await props.params;

  const job = await prisma.job.findFirst({
    where: {
      id: jobId,
      recruiter: { userId: user.id },
    },
    include: {
      applications: {
        include: {
          student: {
            include: {
              user: { select: { name: true, email: true } },
            },
          },
          resume: {
            select: { fileName: true, fileUrl: true, storageKey: true },
          },
        },
        orderBy: { appliedAt: "desc" },
      },
    },
  });

  if (!job) {
    notFound();
  }

  const applicants: ApplicantItem[] = await Promise.all(
    job.applications.map(async (app) => {
      const resumeText = await readResumeText(app.resume?.storageKey);
      const skillMatch = computeSkillMatch({
        requiredSkills: job.requiredSkills,
        studentSkills: app.student.skills,
        resumeText,
      });

      return {
        applicationId: app.id,
        status: app.status,
        appliedAt: app.appliedAt.toISOString(),
        notes: app.notes,
        studentName: app.student.user.name,
        studentEmail: app.student.user.email,
        rollNo: app.student.rollNo,
        department: app.student.department,
        course: app.student.course,
        graduationYear: app.student.graduationYear,
        cgpa: Number(app.student.cgpa.toString()),
        backlogs: app.student.backlogs,
        skills: app.student.skills,
        resumeFileName: app.resume?.fileName ?? null,
        resumeFileUrl: app.resume?.fileUrl ?? null,
        skillMatch,
      };
    }),
  );

  return (
    <DashboardShell
      userName={user.name ?? "Recruiter"}
      userEmail={user.email ?? ""}
      role="RECRUITER"
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link
              href="/recruiter/jobs"
              className="text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              ← Back to Job Postings
            </Link>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              Applicants — {job.title}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {job.location} · {job.jobType} · Min CGPA {Number(job.minCgpa.toString()).toFixed(2)}
            </p>
          </div>
        </div>

        <ApplicantsManager initialApplicants={applicants} />
      </div>
    </DashboardShell>
  );
}
