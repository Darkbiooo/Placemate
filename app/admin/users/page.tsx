import { DashboardShell } from "@/components/dashboard-shell";
import { UsersManager, type AdminUserItem } from "@/components/admin/users-manager";
import { requireRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function AdminUsersPage() {
  const currentUser = await requireRole(["ADMIN"]);

  const users = await prisma.user.findMany({
    include: {
      studentProfile: {
        select: { rollNo: true, department: true, cgpa: true },
      },
      recruiterProfile: {
        select: { companyName: true, isVerified: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const items: AdminUserItem[] = users.map((u) => {
    let subtitle = "Placement Office";
    if (u.studentProfile) {
      subtitle = `${u.studentProfile.rollNo} · ${u.studentProfile.department} · CGPA ${u.studentProfile.cgpa.toString()}`;
    } else if (u.recruiterProfile) {
      subtitle = u.recruiterProfile.companyName;
    }

    return {
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      status: u.status,
      createdAt: u.createdAt.toISOString(),
      subtitle,
      isRecruiter: Boolean(u.recruiterProfile),
      isVerified: u.recruiterProfile?.isVerified ?? null,
    };
  });

  return (
    <DashboardShell
      userName={currentUser.name ?? "Placement Officer"}
      userEmail={currentUser.email ?? ""}
      role="ADMIN"
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">User Management</h1>
          <p className="mt-1 text-sm text-slate-600">
            Activate or deactivate accounts and verify recruiter organizations.
          </p>
        </div>

        <UsersManager initialUsers={items} currentUserId={currentUser.id} />
      </div>
    </DashboardShell>
  );
}
