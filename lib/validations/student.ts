import { z } from "zod";

export const studentProfileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  rollNo: z.string().trim().min(2, "Roll number is required").max(50),
  department: z.string().trim().min(2, "Department is required").max(120),
  course: z.string().trim().min(2, "Course is required").max(80),
  graduationYear: z.coerce.number().int().min(2020).max(2035),
  cgpa: z.coerce.number().min(0, "CGPA cannot be negative").max(10, "CGPA cannot exceed 10"),
  backlogs: z.coerce.number().int().min(0, "Backlogs cannot be negative").max(50),
  phone: z
    .string()
    .trim()
    .max(20, "Phone number is too long")
    .optional()
    .or(z.literal("")),
  skills: z.array(z.string().trim().min(1).max(50)).max(30).default([]),
  bio: z.string().trim().max(1000, "Bio cannot exceed 1000 characters").optional().or(z.literal("")),
});

export const applyJobSchema = z.object({
  jobId: z.string().trim().min(1, "Job ID is required"),
  resumeId: z.string().trim().optional().nullable(),
  notes: z.string().trim().max(500, "Notes cannot exceed 500 characters").optional().or(z.literal("")),
});

export type StudentProfileInput = z.infer<typeof studentProfileSchema>;
export type ApplyJobInput = z.infer<typeof applyJobSchema>;
