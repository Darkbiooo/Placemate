import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const applications = await prisma.application.findMany({
    include: {
      student: {
        include: {
          user: { select: { name: true, email: true } },
        },
      },
      job: {
        include: {
          recruiter: { select: { companyName: true } },
        },
      },
    },
    orderBy: { appliedAt: "desc" },
  });

  const headers = [
    "Student Name",
    "Student Email",
    "Roll No",
    "Department",
    "CGPA",
    "Company",
    "Job Title",
    "Stage",
    "Applied At",
  ];

  const rows = applications.map((app) => [
    escapeCsvCell(app.student.user.name),
    escapeCsvCell(app.student.user.email),
    escapeCsvCell(app.student.rollNo),
    escapeCsvCell(app.student.department),
    escapeCsvCell(app.student.cgpa.toString()),
    escapeCsvCell(app.job.recruiter.companyName),
    escapeCsvCell(app.job.title),
    escapeCsvCell(app.status),
    escapeCsvCell(app.appliedAt.toISOString()),
  ]);

  const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="placemate-applications-report.csv"',
    },
  });
}
