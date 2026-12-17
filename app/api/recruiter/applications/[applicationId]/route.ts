import { NextResponse } from "next/server";
import { auth } from "@/auth";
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

  return NextResponse.json({
    application: updated,
    historyEntry,
  });
}
