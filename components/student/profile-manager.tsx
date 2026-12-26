"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, Star, Trash2, Upload } from "lucide-react";
import { ResumeReviewPanel } from "@/components/student/resume-review-panel";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast-provider";

export interface ResumeItem {
  id: string;
  fileName: string;
  fileUrl: string;
  sizeBytes: number;
  isPrimary: boolean;
  createdAt: string;
}

export interface StudentProfileData {
  name: string;
  email: string;
  rollNo: string;
  department: string;
  course: string;
  graduationYear: number;
  cgpa: number;
  backlogs: number;
  phone: string;
  skills: string[];
  bio: string;
}

interface ProfileManagerProps {
  initialProfile: StudentProfileData;
  initialResumes: ResumeItem[];
}

export function ProfileManager({ initialProfile, initialResumes }: ProfileManagerProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [name, setName] = useState(initialProfile.name);
  const [rollNo, setRollNo] = useState(initialProfile.rollNo);
  const [department, setDepartment] = useState(initialProfile.department);
  const [course, setCourse] = useState(initialProfile.course);
  const [graduationYear, setGraduationYear] = useState(String(initialProfile.graduationYear));
  const [cgpa, setCgpa] = useState(String(initialProfile.cgpa));
  const [backlogs, setBacklogs] = useState(String(initialProfile.backlogs));
  const [phone, setPhone] = useState(initialProfile.phone);
  const [skillsText, setSkillsText] = useState(initialProfile.skills.join(", "));
  const [bio, setBio] = useState(initialProfile.bio);

  const [saving, setSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: "success" | "error"; text: string } | null>(
    null,
  );

  const [resumes, setResumes] = useState<ResumeItem[]>(initialResumes);
  const [uploading, setUploading] = useState(false);
  const [resumeMsg, setResumeMsg] = useState<{ type: "success" | "error"; text: string } | null>(
    null,
  );

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setProfileMsg(null);

    const skills = skillsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const res = await fetch("/api/student/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          rollNo,
          department,
          course,
          graduationYear: Number(graduationYear),
          cgpa: Number(cgpa),
          backlogs: Number(backlogs),
          phone,
          skills,
          bio,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setProfileMsg({ type: "error", text: data.error ?? "Failed to update profile." });
        return;
      }

      setProfileMsg({ type: "success", text: "Profile saved successfully." });
      showToast("success", "Profile saved successfully.");
      router.refresh();
    } catch {
      setProfileMsg({ type: "error", text: "Network error while saving profile." });
      showToast("error", "Network error while saving profile.");
    } finally {
      setSaving(false);
    }
  }

  async function handleResumeUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setResumeMsg(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/student/resumes", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setResumeMsg({ type: "error", text: data.error ?? "Failed to upload resume." });
        return;
      }

      const uploaded: ResumeItem = {
        id: data.resume.id,
        fileName: data.resume.fileName,
        fileUrl: data.resume.fileUrl,
        sizeBytes: data.resume.sizeBytes,
        isPrimary: data.resume.isPrimary,
        createdAt: data.resume.createdAt,
      };

      setResumes((prev) => [
        uploaded,
        ...prev.map((r) => ({ ...r, isPrimary: false })),
      ]);
      setResumeMsg({ type: "success", text: "Resume uploaded and set as primary." });
      router.refresh();
    } catch {
      setResumeMsg({ type: "error", text: "Network error while uploading resume." });
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleSetPrimary(resumeId: string) {
    setResumeMsg(null);
    try {
      const res = await fetch("/api/student/resumes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeId }),
      });

      if (!res.ok) {
        const data = await res.json();
        setResumeMsg({ type: "error", text: data.error ?? "Could not update primary resume." });
        return;
      }

      setResumes((prev) =>
        prev.map((r) => ({ ...r, isPrimary: r.id === resumeId })),
      );
      setResumeMsg({ type: "success", text: "Primary resume updated." });
      router.refresh();
    } catch {
      setResumeMsg({ type: "error", text: "Network error while updating primary resume." });
    }
  }

  async function handleDeleteResume(resumeId: string) {
    setResumeMsg(null);
    try {
      const res = await fetch(`/api/student/resumes?id=${encodeURIComponent(resumeId)}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json();
        setResumeMsg({ type: "error", text: data.error ?? "Could not delete resume." });
        return;
      }

      setResumes((prev) => {
        const remaining = prev.filter((r) => r.id !== resumeId);
        if (remaining.length > 0 && !remaining.some((r) => r.isPrimary)) {
          remaining[0] = { ...remaining[0], isPrimary: true };
        }
        return remaining;
      });
      setResumeMsg({ type: "success", text: "Resume deleted." });
      router.refresh();
    } catch {
      setResumeMsg({ type: "error", text: "Network error while deleting resume." });
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 rounded-xl border border-slate-200/80 bg-slate-50/90 p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Personal & Academic Details</h2>
        <p className="mt-1 text-sm text-slate-500">
          Keep your CGPA, backlogs, and skills up to date for accurate job eligibility checks.
        </p>

        {profileMsg && (
          <div
            className={`mt-4 rounded-lg border px-4 py-3 text-sm ${
              profileMsg.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {profileMsg.text}
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-slate-700">
                Full Name
              </label>
              <input
                id="name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-900 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                disabled
                value={initialProfile.email}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-sm text-slate-500"
              />
            </div>

            <div>
              <label htmlFor="rollNo" className="block text-sm font-medium text-slate-700">
                Roll Number
              </label>
              <input
                id="rollNo"
                type="text"
                required
                value={rollNo}
                onChange={(e) => setRollNo(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-900 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-slate-700">
                Phone Number
              </label>
              <input
                id="phone"
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 9876543210"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-900 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="course" className="block text-sm font-medium text-slate-700">
                Course
              </label>
              <input
                id="course"
                type="text"
                required
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                placeholder="B.Tech"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-900 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="department" className="block text-sm font-medium text-slate-700">
                Department / Branch
              </label>
              <input
                id="department"
                type="text"
                required
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="Computer Science & Engineering"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-900 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="graduationYear" className="block text-sm font-medium text-slate-700">
                Graduation Year
              </label>
              <input
                id="graduationYear"
                type="number"
                required
                min={2020}
                max={2035}
                value={graduationYear}
                onChange={(e) => setGraduationYear(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-900 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="cgpa" className="block text-sm font-medium text-slate-700">
                  CGPA
                </label>
                <input
                  id="cgpa"
                  type="number"
                  step="0.01"
                  required
                  min={0}
                  max={10}
                  value={cgpa}
                  onChange={(e) => setCgpa(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-900 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="backlogs" className="block text-sm font-medium text-slate-700">
                  Active Backlogs
                </label>
                <input
                  id="backlogs"
                  type="number"
                  required
                  min={0}
                  max={50}
                  value={backlogs}
                  onChange={(e) => setBacklogs(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-900 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="skills" className="block text-sm font-medium text-slate-700">
              Skills (comma-separated)
            </label>
            <input
              id="skills"
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="TypeScript, Next.js, PostgreSQL, Prisma"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-900 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="bio" className="block text-sm font-medium text-slate-700">
              Bio / Summary
            </label>
            <textarea
              id="bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Brief summary of your projects, internships, and career interests..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-900 focus:outline-none"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {saving ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </form>
      </div>

      <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-6 shadow-sm h-fit">
        <h2 className="text-lg font-semibold text-slate-900">Resumes</h2>
        <p className="mt-1 text-sm text-slate-500">
          Upload a PDF resume (max 5 MB). Your primary resume is attached automatically when you apply.
        </p>

        {resumeMsg && (
          <div
            className={`mt-4 rounded-lg border px-3 py-2.5 text-sm ${
              resumeMsg.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {resumeMsg.text}
          </div>
        )}

        <label className="mt-4 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors">
          <Upload className="h-4 w-4" />
          <span>{uploading ? "Uploading..." : "Upload PDF Resume"}</span>
          <input
            type="file"
            accept="application/pdf,.pdf"
            disabled={uploading}
            onChange={handleResumeUpload}
            className="hidden"
          />
        </label>

        <div className="mt-5 space-y-3">
          {resumes.length === 0 ? (
            <p className="text-sm text-slate-500">No resumes uploaded yet.</p>
          ) : (
            resumes.map((resume) => (
              <div
                key={resume.id}
                className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 p-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 shrink-0 text-slate-500" />
                    <a
                      href={resume.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="truncate text-sm font-medium text-slate-900 hover:underline"
                    >
                      {resume.fileName}
                    </a>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {(resume.sizeBytes / 1024).toFixed(0)} KB
                    {resume.isPrimary ? " · Primary" : ""}
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  {!resume.isPrimary && (
                    <button
                      type="button"
                      onClick={() => handleSetPrimary(resume.id)}
                      title="Set as primary"
                      className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-amber-600 cursor-pointer"
                    >
                      <Star className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(resume.id)}
                    title="Delete resume"
                    className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {resumes.length > 0 && (
          <div className="mt-5 border-t border-slate-100 pt-4">
            <ResumeReviewPanel buttonLabel="AI Review Primary Resume" />
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(confirmDeleteId)}
        title="Delete Resume"
        description="Are you sure you want to delete this resume? This action cannot be undone."
        onCancel={() => setConfirmDeleteId(null)}
        onConfirm={() => {
          if (confirmDeleteId) {
            void handleDeleteResume(confirmDeleteId);
          }
          setConfirmDeleteId(null);
        }}
      />
    </div>
  );
}
