import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { createNotification } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import { updateApplicationStatusSchema } from "@/lib/validations/recruiter";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ applicationId: string }> },
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.role !== "RECRUITER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { applicationId } = await context.params;
  const body = await request.json().catch(() => ({}));
  const parsed = updateApplicationStatusSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid status update" },
      { status: 400 },
    );
  }

  const existing = await prisma.application.findFirst({
    where: {
      id: applicationId,
      job: {
        recruiter: { userId: session.user.id },
      },
    },
    select: {
      id: true,
      status: true,
      student: {
        select: {
          user: { select: { id: true, email: true } },
        },
      },
      job: {
        select: {
          title: true,
          recruiter: { select: { companyName: true } },
        },
      },
    },
  });

  if (!existing) {
    return NextResponse.json({ error: "Application not found" }, { status: 404 });
  }

  const { status, remarks } = parsed.data;

  const [updated, historyEntry] = await prisma.$transaction([
    prisma.application.update({
      where: { id: existing.id },
      data: { status },
    }),
    prisma.applicationStatusHistory.create({
      data: {
        applicationId: existing.id,
        fromStatus: existing.status,
        toStatus: status,
        changedById: session.user.id,
        remarks: remarks || `Stage updated to ${status} by recruiter`,
      },
    }),
  ]);

  await createNotification({
    userId: existing.student.user.id,
    emailTo: existing.student.user.email,
    title: `Application Update: ${existing.job.title}`,
    message: `Your application at ${existing.job.recruiter.companyName} is now ${status}.`,
    link: "/student/applications",
  });

  return NextResponse.json({
    application: updated,
    historyEntry,
  });
}
