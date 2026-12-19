import { z } from "zod";

export const recruiterProfileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  companyName: z.string().trim().min(2, "Company name is required").max(120),
  designation: z.string().trim().max(100).optional().or(z.literal("")),
  website: z
    .string()
    .trim()
    .url("Please enter a valid URL (including https://)")
    .optional()
    .or(z.literal("")),
  industry: z.string().trim().max(100).optional().or(z.literal("")),
  contactPhone: z.string().trim().max(20).optional().or(z.literal("")),
  description: z.string().trim().max(1500).optional().or(z.literal("")),
});

export const createJobSchema = z.object({
  title: z.string().trim().min(3, "Job title must be at least 3 characters").max(120),
  description: z.string().trim().min(10, "Job description must be at least 10 characters").max(5000),
  location: z.string().trim().min(2, "Location is required").max(120),
  jobType: z.string().trim().min(2, "Job type is required").max(50).default("Full-Time"),
  compensation: z.string().trim().max(100).optional().or(z.literal("")),
  deadline: z.string().min(1, "Application deadline is required"),
  minCgpa: z.coerce.number().min(0, "Min CGPA cannot be negative").max(10, "Min CGPA cannot exceed 10").default(0),
  maxBacklogs: z.coerce.number().int().min(0, "Max backlogs cannot be negative").max(50).default(0),
  allowedBranches: z.array(z.string().trim().min(1).max(100)).max(30).default([]),
  allowedYears: z.array(z.coerce.number().int().min(2020).max(2035)).max(15).default([]),
  requiredSkills: z.array(z.string().trim().min(1).max(50)).max(30).default([]),
});

export const updateJobStatusSchema = z.object({
  status: z.enum(["OPEN", "CLOSED"]),
});

export const updateJobSchema = createJobSchema.partial().extend({
  status: z.enum(["OPEN", "CLOSED"]).optional(),
});

export const updateApplicationStatusSchema = z.object({
  status: z.enum(["APPLIED", "SHORTLISTED", "INTERVIEW", "SELECTED", "REJECTED"]),
  remarks: z.string().trim().max(500).optional().or(z.literal("")),
});

export type RecruiterProfileInput = z.infer<typeof recruiterProfileSchema>;
export type CreateJobInput = z.infer<typeof createJobSchema>;
export type UpdateApplicationStatusInput = z.infer<typeof updateApplicationStatusSchema>;
