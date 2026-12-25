import { describe, expect, it } from "vitest";
import { studentProfileSchema, applyJobSchema } from "@/lib/validations/student";
import { createJobSchema, updateApplicationStatusSchema } from "@/lib/validations/recruiter";
import { moderateJobSchema, updateAdminUserSchema } from "@/lib/validations/admin";

describe("Zod validation schemas", () => {
  it("validates valid student profile input", () => {
    const parsed = studentProfileSchema.safeParse({
      name: "Aditya Singh",
      rollNo: "2400971530015",
      department: "CSE",
      course: "B.Tech",
      graduationYear: "2027",
      cgpa: "8.75",
      backlogs: "0",
      phone: "",
      skills: ["TypeScript", "Next.js"],
      bio: "",
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects invalid CGPA above 10", () => {
    const parsed = studentProfileSchema.safeParse({
      name: "Aditya Singh",
      rollNo: "2400971530015",
      department: "CSE",
      course: "B.Tech",
      graduationYear: 2027,
      cgpa: 10.5,
      backlogs: 0,
      skills: [],
    });
    expect(parsed.success).toBe(false);
  });

  it("validates job application payload", () => {
    expect(
      applyJobSchema.safeParse({ jobId: "job_123", resumeId: null, notes: "" }).success,
    ).toBe(true);
    expect(applyJobSchema.safeParse({ jobId: "" }).success).toBe(false);
  });

  it("validates recruiter job creation and stage updates", () => {
    expect(
      createJobSchema.safeParse({
        title: "Software Engineer",
        description: "Build full-stack web applications using Next.js and PostgreSQL.",
        location: "Bengaluru",
        jobType: "Full-Time",
        deadline: "2026-12-31",
        minCgpa: 7.0,
        maxBacklogs: 0,
        allowedBranches: ["CSE"],
        allowedYears: [2027],
        requiredSkills: ["TypeScript"],
      }).success,
    ).toBe(true);

    expect(
      updateApplicationStatusSchema.safeParse({ status: "SHORTLISTED", remarks: "Strong CV" })
        .success,
    ).toBe(true);
  });

  it("validates admin moderation and user update schemas", () => {
    expect(moderateJobSchema.safeParse({ status: "OPEN" }).success).toBe(true);
    expect(updateAdminUserSchema.safeParse({ status: "INACTIVE", isVerified: true }).success).toBe(
      true,
    );
  });
});
