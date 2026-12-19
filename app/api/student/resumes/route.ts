import { NextResponse } from "next/server";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

const MAX_RESUME_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.role !== "STUDENT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const student = await prisma.studentProfile.findUnique({
    where: { userId: session.user.id },
    select: { id: true },
  });

  if (!student) {
    return NextResponse.json(
      { error: "Please save your student profile before uploading a resume." },
      { status: 400 },
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please select a PDF file to upload." }, { status: 400 });
    }

    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      return NextResponse.json({ error: "Only PDF resumes are supported." }, { status: 400 });
    }

    if (file.size === 0 || file.size > MAX_RESUME_BYTES) {
      return NextResponse.json(
        { error: "Resume file must be between 1 byte and 5 MB." },
        { status: 400 },
      );
    }

    const safeBaseName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const uniqueName = `${crypto.randomUUID()}-${safeBaseName}`;
    const storageKey = `${student.id}/${uniqueName}`;
    const absoluteDir = path.join(process.cwd(), "storage", "resumes", student.id);
    await mkdir(absoluteDir, { recursive: true });

    const buffer = Buffer.from(await file.arrayBuffer());
    const absoluteFilePath = path.join(absoluteDir, uniqueName);
    await writeFile(absoluteFilePath, buffer);

    const resumeId = crypto.randomUUID();
    const fileUrl = `/api/resumes/${resumeId}`;

    const resume = await prisma.$transaction(async (tx) => {
      await tx.resume.updateMany({
        where: { studentId: student.id, isPrimary: true },
        data: { isPrimary: false },
      });

      return tx.resume.create({
        data: {
          id: resumeId,
          studentId: student.id,
          fileName: file.name,
          fileUrl,
          storageKey,
          mimeType: "application/pdf",
          sizeBytes: file.size,
          isPrimary: true,
        },
      });
    });

    return NextResponse.json({ resume }, { status: 201 });
  } catch (error) {
    console.error("Resume upload error:", error);
    return NextResponse.json({ error: "Failed to upload resume." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.role !== "STUDENT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const student = await prisma.studentProfile.findUnique({
    where: { userId: session.user.id },
    select: { id: true },
  });

  if (!student) {
    return NextResponse.json({ error: "Student profile not found" }, { status: 404 });
  }

  const { resumeId } = (await request.json().catch(() => ({}))) as { resumeId?: string };
  if (!resumeId) {
    return NextResponse.json({ error: "resumeId is required" }, { status: 400 });
  }

  const existing = await prisma.resume.findFirst({
    where: { id: resumeId, studentId: student.id },
  });

  if (!existing) {
    return NextResponse.json({ error: "Resume not found" }, { status: 404 });
  }

  await prisma.$transaction([
    prisma.resume.updateMany({
      where: { studentId: student.id, isPrimary: true },
      data: { isPrimary: false },
    }),
    prisma.resume.update({
      where: { id: resumeId },
      data: { isPrimary: true },
    }),
  ]);

  return NextResponse.json({ message: "Primary resume updated" });
}

export async function DELETE(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.role !== "STUDENT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const student = await prisma.studentProfile.findUnique({
    where: { userId: session.user.id },
    select: { id: true },
  });

  if (!student) {
    return NextResponse.json({ error: "Student profile not found" }, { status: 404 });
  }

  const { searchParams } = new URL(request.url);
  const resumeId = searchParams.get("id");
  if (!resumeId) {
    return NextResponse.json({ error: "Resume id is required" }, { status: 400 });
  }

  const existing = await prisma.resume.findFirst({
    where: { id: resumeId, studentId: student.id },
  });

  if (!existing) {
    return NextResponse.json({ error: "Resume not found" }, { status: 404 });
  }

  await prisma.resume.delete({ where: { id: resumeId } });

  // Best-effort cleanup of private (and any legacy public) file
  const privatePath = path.join(process.cwd(), "storage", "resumes", existing.storageKey);
  const legacyPublicPath = path.join(process.cwd(), "public", existing.fileUrl.replace(/^\//, ""));
  await unlink(privatePath).catch(() => undefined);
  await unlink(legacyPublicPath).catch(() => undefined);

  // If the deleted resume was primary, promote the newest remaining resume
  if (existing.isPrimary) {
    const newest = await prisma.resume.findFirst({
      where: { studentId: student.id },
      orderBy: { createdAt: "desc" },
    });
    if (newest) {
      await prisma.resume.update({
        where: { id: newest.id },
        data: { isPrimary: true },
      });
    }
  }

  return NextResponse.json({ message: "Resume deleted" });
}
