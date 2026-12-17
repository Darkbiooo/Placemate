import { z } from "zod";

export const updateAdminUserSchema = z.object({
  status: z.enum(["ACTIVE", "INACTIVE", "PENDING_VERIFICATION"]).optional(),
  isVerified: z.boolean().optional(),
});

export const moderateJobSchema = z.object({
  status: z.enum(["PENDING_APPROVAL", "OPEN", "CLOSED", "REJECTED"]),
});

export type UpdateAdminUserInput = z.infer<typeof updateAdminUserSchema>;
export type ModerateJobInput = z.infer<typeof moderateJobSchema>;
