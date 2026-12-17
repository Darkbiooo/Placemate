import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
    email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password is too long"),
    role: z.enum(["STUDENT", "RECRUITER"]),
    // Student-specific fields (required when role === "STUDENT")
    rollNo: z.string().trim().optional(),
    department: z.string().trim().optional(),
    course: z.string().trim().optional(),
    graduationYear: z.coerce.number().int().min(2020).max(2035).optional(),
    cgpa: z.coerce.number().min(0).max(10).optional(),
    // Recruiter-specific fields (required when role === "RECRUITER")
    companyName: z.string().trim().optional(),
    designation: z.string().trim().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === "STUDENT") {
      if (!data.rollNo) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Roll number is required for student registration",
          path: ["rollNo"],
        });
      }
      if (!data.department) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Department is required for student registration",
          path: ["department"],
        });
      }
      if (!data.course) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Course is required for student registration",
          path: ["course"],
        });
      }
      if (!data.graduationYear) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Graduation year is required for student registration",
          path: ["graduationYear"],
        });
      }
      if (data.cgpa === undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "CGPA is required for student registration",
          path: ["cgpa"],
        });
      }
    }

    if (data.role === "RECRUITER" && !data.companyName) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Company name is required for recruiter registration",
        path: ["companyName"],
      });
    }
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
