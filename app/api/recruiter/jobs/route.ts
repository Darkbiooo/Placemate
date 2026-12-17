import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { createJobSchema } from "@/lib/validations/recruiter";

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.role !== "RECRUITER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const recruiter = await prisma.recruiterProfile.findUnique({
    where: { userId: session.user.id },
    select: { id: true },
  });

  if (!recruiter) {
    return NextResponse.json({ jobs: [] });
  }

  const jobs = await prisma.job.findMany({
    where: { recruiterId: recruiter.id },
    include: {
      _count: { select: { applications: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    jobs: jobs.map((j) => ({
      ...j,
      minCgpa: Number(j.minCgpa.toString()),
    })),
  });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.role !== "RECRUITER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const recruiter = await prisma.recruiterProfile.findUnique({
      where: { userId: session.user.id },
      select: { id: true, isVerified: true },
    });

    if (!recruiter) {
      return NextResponse.json(
        { error: "Please complete your company profile before posting a job." },
        { status: 400 },
      );
    }

    const body = await request.json();
    const parsed = createJobSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid job details" },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const deadlineDate = new Date(data.deadline);
    if (Number.isNaN(deadlineDate.getTime()) || deadlineDate <= new Date()) {
      return NextResponse.json(
        { error: "Deadline must be a valid future date." },
        { status: 400 },
      );
    }

    const job = await prisma.job.create({
      data: {
        recruiterId: recruiter.id,
        title: data.title,
        description: data.description,
        location: data.location,
        jobType: data.jobType,
        compensation: data.compensation || null,
        deadline: deadlineDate,
        status: recruiter.isVerified ? "OPEN" : "PENDING_APPROVAL",
        minCgpa: data.minCgpa,
        maxBacklogs: data.maxBacklogs,
        allowedBranches: data.allowedBranches,
        allowedYears: data.allowedYears,
        requiredSkills: data.requiredSkills,
      },
      include: {
        _count: { select: { applications: true } },
      },
    });

    return NextResponse.json(
      {
        job: {
          ...job,
          minCgpa: Number(job.minCgpa.toString()),
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Create job error:", error);
    return NextResponse.json({ error: "Failed to create job posting" }, { status: 500 });
  }
}
