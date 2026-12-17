import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { AccountStatus, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validations/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const existingUser = await prisma.user.findUnique({
      where: { email: data.email },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      );
    }

    if (data.role === "STUDENT" && data.rollNo) {
      const existingRoll = await prisma.studentProfile.findUnique({
        where: { rollNo: data.rollNo },
      });
      if (existingRoll) {
        return NextResponse.json(
          { error: "A student with this roll number is already registered" },
          { status: 409 }
        );
      }
    }

    const passwordHash = await bcrypt.hash(data.password, 12);

    const user = await prisma.user.create({
      data: {
        email: data.email,
        name: data.name,
        passwordHash,
        role: data.role === "RECRUITER" ? Role.RECRUITER : Role.STUDENT,
        status: AccountStatus.ACTIVE,
        ...(data.role === "STUDENT"
          ? {
              studentProfile: {
                create: {
                  rollNo: data.rollNo!,
                  department: data.department!,
                  course: data.course!,
                  graduationYear: data.graduationYear!,
                  cgpa: data.cgpa!,
                },
              },
            }
          : {
              recruiterProfile: {
                create: {
                  companyName: data.companyName!,
                  designation: data.designation,
                },
              },
            }),
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
      },
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    console.error("Registration error:", error);
    return NextResponse.json(
      { error: "Unable to complete registration" },
      { status: 500 }
    );
  }
}
