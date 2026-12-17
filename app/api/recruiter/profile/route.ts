import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { recruiterProfileSchema } from "@/lib/validations/recruiter";

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.role !== "RECRUITER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      recruiterProfile: true,
    },
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  return NextResponse.json({
    name: user.name,
    email: user.email,
    profile: user.recruiterProfile,
  });
}

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.role !== "RECRUITER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = recruiterProfileSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid recruiter profile data",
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
      prisma.recruiterProfile.upsert({
        where: { userId: session.user.id },
        update: {
          companyName: data.companyName,
          designation: data.designation || null,
          website: data.website || null,
          industry: data.industry || null,
          contactPhone: data.contactPhone || null,
          description: data.description || null,
        },
        create: {
          userId: session.user.id,
          companyName: data.companyName,
          designation: data.designation || null,
          website: data.website || null,
          industry: data.industry || null,
          contactPhone: data.contactPhone || null,
          description: data.description || null,
        },
      }),
    ]);

    return NextResponse.json({
      message: "Company profile updated successfully",
      profile: updated,
    });
  } catch (error) {
    console.error("Update recruiter profile error:", error);
    return NextResponse.json({ error: "Unable to update company profile" }, { status: 500 });
  }
}
