import { NextResponse } from "next/server";
import { auth } from "@/auth";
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
    select: { id: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Job posting not found" }, { status: 404 });
  }

  const updated = await prisma.job.update({
    where: { id: jobId },
    data: { status: parsed.data.status },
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
  if (session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { jobId } = await context.params;
  const existing = await prisma.job.findUnique({
    where: { id: jobId },
    select: { id: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Job posting not found" }, { status: 404 });
  }

  await prisma.job.delete({ where: { id: jobId } });
  return NextResponse.json({ message: "Job posting deleted" });
}
