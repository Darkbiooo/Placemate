import { z } from "zod";
import { createJobSchema } from "@/lib/validations/recruiter";

export const updateAdminUserSchema = z.object({
  status: z.enum(["ACTIVE", "INACTIVE", "PENDING_VERIFICATION"]).optional(),
  isVerified: z.boolean().optional(),
});

export const moderateJobSchema = createJobSchema.partial().extend({
  status: z.enum(["PENDING_APPROVAL", "OPEN", "CLOSED", "REJECTED"]).optional(),
});

export type UpdateAdminUserInput = z.infer<typeof updateAdminUserSchema>;
export type ModerateJobInput = z.infer<typeof moderateJobSchema>;
