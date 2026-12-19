import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { createNotification } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import { moderateJobSchema } from "@/lib/validations/admin";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ jobId: string }> },
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { jobId } = await context.params;
  const body = await request.json().catch(() => ({}));
  const parsed = moderateJobSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid job status" },
      { status: 400 },
    );
  }

  const existing = await prisma.job.findUnique({
    where: { id: jobId },
    select: {
      id: true,
      title: true,
      status: true,
      recruiter: {
        select: {
          user: { select: { id: true, email: true } },
        },
      },
    },
  });

  if (!existing) {
    return NextResponse.json({ error: "Job posting not found" }, { status: 404 });
  }

  const data = parsed.data;
  let deadlineDate: Date | undefined;
  if (data.deadline !== undefined) {
    deadlineDate = new Date(data.deadline);
    if (Number.isNaN(deadlineDate.getTime())) {
      return NextResponse.json({ error: "Invalid deadline date." }, { status: 400 });
    }
  }

  const updated = await prisma.job.update({
    where: { id: jobId },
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

  if (data.status !== undefined && data.status !== existing.status) {
    await createNotification({
      userId: existing.recruiter.user.id,
      emailTo: existing.recruiter.user.email,
      title: `Job Posting ${data.status}`,
      message: `Your job posting "${updated.title}" was updated to ${data.status} by the placement cell.`,
      link: "/recruiter/jobs",
    });
  }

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
  if (session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { jobId } = await context.params;
  const existing = await prisma.job.findUnique({
    where: { id: jobId },
    select: {
      id: true,
      title: true,
      status: true,
      recruiter: {
        select: {
          user: { select: { id: true, email: true } },
        },
      },
    },
  });

  if (!existing) {
    return NextResponse.json({ error: "Job posting not found" }, { status: 404 });
  }

  await prisma.job.delete({ where: { id: jobId } });
  return NextResponse.json({ message: "Job posting deleted" });
}
