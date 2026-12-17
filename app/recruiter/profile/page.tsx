import { DashboardShell } from "@/components/dashboard-shell";
import { RecruiterProfileManager } from "@/components/recruiter/profile-manager";
import { requireRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function RecruiterProfilePage() {
  const user = await requireRole(["RECRUITER"]);

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    include: { recruiterProfile: true },
  });

  const profile = dbUser?.recruiterProfile;

  return (
    <DashboardShell
      userName={dbUser?.name ?? user.name ?? "Recruiter"}
      userEmail={dbUser?.email ?? user.email ?? ""}
      role="RECRUITER"
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Company Profile</h1>
          <p className="mt-1 text-sm text-slate-600">
            Keep your organization details up to date for campus recruitment drives.
          </p>
        </div>

        <RecruiterProfileManager
          initialProfile={{
            name: dbUser?.name ?? user.name ?? "",
            email: dbUser?.email ?? user.email ?? "",
            companyName: profile?.companyName ?? "",
            designation: profile?.designation ?? "",
            website: profile?.website ?? "",
            industry: profile?.industry ?? "",
            contactPhone: profile?.contactPhone ?? "",
            description: profile?.description ?? "",
            isVerified: profile?.isVerified ?? false,
          }}
        />
      </div>
    </DashboardShell>
  );
}
