import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { createNotification } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import { updateAdminUserSchema } from "@/lib/validations/admin";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ userId: string }> },
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { userId } = await context.params;
  const body = await request.json().catch(() => ({}));
  const parsed = updateAdminUserSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid user update payload" },
      { status: 400 },
    );
  }

  const { status, isVerified } = parsed.data;

  if (userId === session.user.id && status && status !== "ACTIVE") {
    return NextResponse.json(
      { error: "You cannot deactivate your own admin account." },
      { status: 400 },
    );
  }

  const existing = await prisma.user.findUnique({
    where: { id: userId },
    include: { recruiterProfile: { select: { id: true, isVerified: true } } },
  });

  if (!existing) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  if (status) {
    await prisma.user.update({
      where: { id: userId },
      data: { status },
    });
  }

  if (typeof isVerified === "boolean" && existing.recruiterProfile) {
    await prisma.recruiterProfile.update({
      where: { id: existing.recruiterProfile.id },
      data: { isVerified },
    });

    if (isVerified !== existing.recruiterProfile.isVerified) {
      await createNotification({
        userId: existing.id,
        emailTo: existing.email,
        title: isVerified ? "Company Verified" : "Verification Removed",
        message: isVerified
          ? "Your recruiter account has been verified by the placement cell. New job postings will go live immediately."
          : "Your recruiter verification status was removed by the placement cell.",
        link: "/recruiter/profile",
      });
    }
  }

  return NextResponse.json({ message: "User updated successfully" });
}
