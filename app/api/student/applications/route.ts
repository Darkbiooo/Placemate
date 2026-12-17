import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { checkJobEligibility } from "@/lib/eligibility";
import { applyJobSchema } from "@/lib/validations/student";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.role !== "STUDENT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = applyJobSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid application data" },
        { status: 400 },
      );
    }

    const { jobId, resumeId, notes } = parsed.data;

    const student = await prisma.studentProfile.findUnique({
      where: { userId: session.user.id },
      include: {
        resumes: {
          orderBy: [{ isPrimary: "desc" }, { createdAt: "desc" }],
        },
      },
    });

    if (!student) {
      return NextResponse.json(
        { error: "Please complete your student profile before applying." },
        { status: 400 },
      );
    }

    const job = await prisma.job.findUnique({
      where: { id: jobId },
    });

    if (!job) {
      return NextResponse.json({ error: "Job posting not found." }, { status: 404 });
    }

    const eligibility = checkJobEligibility(student, job);
    if (!eligibility.eligible) {
      return NextResponse.json(
        { error: eligibility.reasons[0] ?? "You are not eligible for this job." },
        { status: 400 },
      );
    }

    let selectedResumeId: string | null = null;
    if (resumeId) {
      const ownsResume = student.resumes.some((r) => r.id === resumeId);
      if (!ownsResume) {
        return NextResponse.json({ error: "Selected resume was not found." }, { status: 400 });
      }
      selectedResumeId = resumeId;
    } else if (student.resumes[0]) {
      selectedResumeId = student.resumes[0].id;
    }

    const application = await prisma.$transaction(async (tx) => {
      const created = await tx.application.create({
        data: {
          jobId: job.id,
          studentId: student.id,
          resumeId: selectedResumeId,
          status: "APPLIED",
          notes: notes || null,
        },
      });

      await tx.applicationStatusHistory.create({
        data: {
          applicationId: created.id,
          fromStatus: null,
          toStatus: "APPLIED",
          changedById: session.user.id,
          remarks: "Application submitted by student",
        },
      });

      return created;
    });

    return NextResponse.json({ application }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json(
        { error: "You have already applied to this job." },
        { status: 409 },
      );
    }
    console.error("Apply job error:", error);
    return NextResponse.json({ error: "Failed to submit application." }, { status: 500 });
  }
}
