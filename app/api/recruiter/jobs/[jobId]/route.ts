import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { updateJobSchema } from "@/lib/validations/recruiter";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ jobId: string }> },
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.role !== "RECRUITER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { jobId } = await context.params;
  const body = await request.json().catch(() => ({}));
  const parsed = updateJobSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid job update data" },
      { status: 400 },
    );
  }

  const job = await prisma.job.findFirst({
    where: {
      id: jobId,
      recruiter: { userId: session.user.id },
    },
    select: { id: true, status: true },
  });

  if (!job) {
    return NextResponse.json({ error: "Job posting not found" }, { status: 404 });
  }

  const data = parsed.data;
  if (
    data.status !== undefined &&
    (job.status === "PENDING_APPROVAL" || job.status === "REJECTED")
  ) {
    return NextResponse.json(
      { error: "Cannot change status of a job that is pending approval or rejected." },
      { status: 400 },
    );
  }

  let deadlineDate: Date | undefined;
  if (data.deadline !== undefined) {
    deadlineDate = new Date(data.deadline);
    if (Number.isNaN(deadlineDate.getTime())) {
      return NextResponse.json({ error: "Invalid deadline date." }, { status: 400 });
    }
  }

  const updated = await prisma.job.update({
    where: { id: job.id },
    data: {
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(data.description !== undefined ? { description: data.description } : {}),
      ...(data.location !== undefined ? { location: data.location } : {}),
      ...(data.jobType !== undefined ? { jobType: data.jobType } : {}),
      ...(data.compensation !== undefined
        ? { compensation: data.compensation || null }
        : {}),
      ...(deadlineDate !== undefined ? { deadline: deadlineDate } : {}),
      ...(data.minCgpa !== undefined ? { minCgpa: data.minCgpa } : {}),
      ...(data.maxBacklogs !== undefined ? { maxBacklogs: data.maxBacklogs } : {}),
      ...(data.allowedBranches !== undefined
        ? { allowedBranches: data.allowedBranches }
        : {}),
      ...(data.allowedYears !== undefined ? { allowedYears: data.allowedYears } : {}),
      ...(data.requiredSkills !== undefined
        ? { requiredSkills: data.requiredSkills }
        : {}),
      ...(data.status !== undefined ? { status: data.status } : {}),
    },
  });

  return NextResponse.json({
    job: {
      ...updated,
      minCgpa: Number(updated.minCgpa.toString()),
    },
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ jobId: string }> },
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.role !== "RECRUITER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { jobId } = await context.params;

  const job = await prisma.job.findFirst({
    where: {
      id: jobId,
      recruiter: { userId: session.user.id },
    },
    select: { id: true },
  });

  if (!job) {
    return NextResponse.json({ error: "Job posting not found" }, { status: 404 });
  }

  await prisma.job.delete({ where: { id: job.id } });
  return NextResponse.json({ message: "Job posting deleted" });
}
