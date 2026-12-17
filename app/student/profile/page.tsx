import { DashboardShell } from "@/components/dashboard-shell";
import { ProfileManager } from "@/components/student/profile-manager";
import { requireRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function StudentProfilePage() {
  const user = await requireRole(["STUDENT"]);

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    include: {
      studentProfile: {
        include: {
          resumes: {
            orderBy: [{ isPrimary: "desc" }, { createdAt: "desc" }],
          },
        },
      },
    },
  });

  const profile = dbUser?.studentProfile;

  return (
    <DashboardShell
      userName={dbUser?.name ?? user.name ?? "Student"}
      userEmail={dbUser?.email ?? user.email ?? ""}
      role="STUDENT"
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Student Profile & Resumes</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage your academic record, skills, and uploaded resumes.
          </p>
        </div>

        <ProfileManager
          initialProfile={{
            name: dbUser?.name ?? user.name ?? "",
            email: dbUser?.email ?? user.email ?? "",
            rollNo: profile?.rollNo ?? "",
            department: profile?.department ?? "",
            course: profile?.course ?? "B.Tech",
            graduationYear: profile?.graduationYear ?? new Date().getFullYear() + 1,
            cgpa: profile ? Number(profile.cgpa.toString()) : 0,
            backlogs: profile?.backlogs ?? 0,
            phone: profile?.phone ?? "",
            skills: profile?.skills ?? [],
            bio: profile?.bio ?? "",
          }}
          initialResumes={(profile?.resumes ?? []).map((r) => ({
            id: r.id,
            fileName: r.fileName,
            fileUrl: r.fileUrl,
            sizeBytes: r.sizeBytes,
            isPrimary: r.isPrimary,
            createdAt: r.createdAt.toISOString(),
          }))}
        />
      </div>
    </DashboardShell>
  );
}
