import { z } from "zod";
import { createJobSchema } from "@/lib/validations/recruiter";

export const updateAdminUserSchema = z.object({
  status: z.enum(["ACTIVE", "INACTIVE", "PENDING_VERIFICATION"]).optional(),
  isVerified: z.boolean().optional(),
});

export const moderateJobSchema = createJobSchema.partial().extend({
  status: z.enum(["PENDING_APPROVAL", "OPEN", "CLOSED", "REJECTED"]).optional(),
});

export const createAdminSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password is too long"),
});

export type UpdateAdminUserInput = z.infer<typeof updateAdminUserSchema>;
export type ModerateJobInput = z.infer<typeof moderateJobSchema>;
export type CreateAdminInput = z.infer<typeof createAdminSchema>;
