import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { studentProfileSchema } from "@/lib/validations/student";

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.role !== "STUDENT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      studentProfile: {
        include: {
          resumes: {
            orderBy: [{ isPrimary: "desc" }, { createdAt: "desc" }],
          },
        },
      },
    },
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  return NextResponse.json({
    name: user.name,
    email: user.email,
    profile: user.studentProfile
      ? {
          ...user.studentProfile,
          cgpa: Number(user.studentProfile.cgpa.toString()),
        }
      : null,
  });
}

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.role !== "STUDENT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = studentProfileSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid profile data",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const data = parsed.data;

    const [, updated] = await prisma.$transaction([
      prisma.user.update({
        where: { id: session.user.id },
        data: { name: data.name },
      }),
      prisma.studentProfile.upsert({
        where: { userId: session.user.id },
        update: {
          rollNo: data.rollNo,
          department: data.department,
          course: data.course,
          graduationYear: data.graduationYear,
          cgpa: data.cgpa,
          backlogs: data.backlogs,
          phone: data.phone || null,
          skills: data.skills,
          bio: data.bio || null,
        },
        create: {
          userId: session.user.id,
          rollNo: data.rollNo,
          department: data.department,
          course: data.course,
          graduationYear: data.graduationYear,
          cgpa: data.cgpa,
          backlogs: data.backlogs,
          phone: data.phone || null,
          skills: data.skills,
          bio: data.bio || null,
        },
      }),
    ]);

    return NextResponse.json({
      message: "Profile updated successfully",
      profile: {
        ...updated,
        cgpa: Number(updated.cgpa.toString()),
      },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json(
        { error: "That roll number is already associated with another student." },
        { status: 409 },
      );
    }
    console.error("Update student profile error:", error);
    return NextResponse.json({ error: "Unable to update profile" }, { status: 500 });
  }
}
