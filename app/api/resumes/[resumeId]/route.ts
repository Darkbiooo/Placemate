import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: Request,
  context: { params: Promise<{ resumeId: string }> },
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { resumeId } = await context.params;

  const resume = await prisma.resume.findUnique({
    where: { id: resumeId },
    include: {
      student: { select: { userId: true } },
    },
  });

  if (!resume) {
    return NextResponse.json({ error: "Resume not found" }, { status: 404 });
  }

  let authorized = false;

  if (session.user.role === "ADMIN") {
    authorized = true;
  } else if (session.user.role === "STUDENT") {
    authorized = resume.student.userId === session.user.id;
  } else if (session.user.role === "RECRUITER") {
    const application = await prisma.application.findFirst({
      where: {
        resumeId: resume.id,
        job: {
          recruiter: { userId: session.user.id },
        },
      },
      select: { id: true },
    });
    authorized = Boolean(application);
  }

  if (!authorized) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const privatePath = path.join(process.cwd(), "storage", "resumes", resume.storageKey);
  const legacyPublicPath = path.join(
    process.cwd(),
    "public",
    "uploads",
    "resumes",
    resume.storageKey,
  );

  let fileBuffer: Buffer;
  try {
    fileBuffer = await readFile(privatePath);
  } catch {
    try {
      fileBuffer = await readFile(legacyPublicPath);
    } catch {
      return NextResponse.json({ error: "Resume file not found on storage" }, { status: 404 });
    }
  }

  const safeFileName = resume.fileName.replace(/["\r\n]/g, "_");

  return new NextResponse(new Uint8Array(fileBuffer), {
    status: 200,
    headers: {
      "Content-Type": resume.mimeType || "application/pdf",
      "Content-Disposition": `inline; filename="${safeFileName}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
