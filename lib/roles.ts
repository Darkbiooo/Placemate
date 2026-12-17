import type { Role } from "@prisma/client";

export function getDashboardPathForRole(role: Role): string {
  switch (role) {
    case "ADMIN":
      return "/admin/dashboard";
    case "RECRUITER":
      return "/recruiter/dashboard";
    case "STUDENT":
    default:
      return "/student/dashboard";
  }
}
