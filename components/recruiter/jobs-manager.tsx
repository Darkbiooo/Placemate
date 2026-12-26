"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Briefcase, Calendar, MapPin, Pencil, Plus, Sparkles, Trash2, Users } from "lucide-react";
import { JobEditForm, type EditableJobValues } from "@/components/shared/job-edit-form";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { useToast } from "@/components/ui/toast-provider";

export interface RecruiterJobItem {
  id: string;
  title: string;
  description: string;
  location: string;
  jobType: string;
  compensation: string | null;
  deadline: string;
  status: string;
  minCgpa: number;
  maxBacklogs: number;
  allowedBranches: string[];
  allowedYears: number[];
  requiredSkills: string[];
  applicantCount: number;
}

interface JobsManagerProps {
  initialJobs: RecruiterJobItem[];
  hasProfile: boolean;
}

const STATUS_BADGE: Record<string, string> = {
  OPEN: "bg-emerald-50 text-emerald-700",
  CLOSED: "bg-slate-100 text-slate-700",
  PENDING_APPROVAL: "bg-amber-50 text-amber-700",
  REJECTED: "bg-red-50 text-red-700",
};

export function JobsManager({ initialJobs, hasProfile }: JobsManagerProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const [jobs, setJobs] = useState<RecruiterJobItem[]>(initialJobs);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [jobType, setJobType] = useState("Full-Time");
  const [compensation, setCompensation] = useState("");
  const [deadline, setDeadline] = useState("");
  const [minCgpa, setMinCgpa] = useState("6.5");
  const [maxBacklogs, setMaxBacklogs] = useState("0");
  const [allowedBranchesText, setAllowedBranchesText] = useState("");
  const [allowedYearsText, setAllowedYearsText] = useState("");
  const [requiredSkillsText, setRequiredSkillsText] = useState("");
  const [description, setDescription] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [draftingAi, setDraftingAi] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null,
  );

  async function handleDraftWithAi() {
    if (!title.trim()) {
      const msg = "Enter a job title first to draft with AI.";
      setFeedback({ type: "error", text: msg });
      showToast("error", msg);
      return;
    }

    setDraftingAi(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/recruiter/jobs/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          jobType,
          location,
          hints: requiredSkillsText,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        const msg = data.error ?? "Failed to draft job description.";
        setFeedback({ type: "error", text: msg });
        showToast("error", msg);
        return;
      }

      setDescription(data.description ?? "");
      if (Array.isArray(data.requiredSkills) && data.requiredSkills.length > 0) {
        setRequiredSkillsText(data.requiredSkills.join(", "));
      }
      showToast(
        "success",
        data.mode === "ai"
          ? "Drafted job description & skills with Gemini AI."
          : "Drafted template job description & skills.",
      );
    } catch {
      showToast("error", "Network error while drafting job description.");
    } finally {
      setDraftingAi(false);
    }
  }

  async function handleCreateJob(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    const allowedBranches = allowedBranchesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const allowedYears = allowedYearsText
      .split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => !Number.isNaN(n) && n > 0);
    const requiredSkills = requiredSkillsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const res = await fetch("/api/recruiter/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          location,
          jobType,
          compensation,
          deadline,
          minCgpa: Number(minCgpa),
          maxBacklogs: Number(maxBacklogs),
          allowedBranches,
          allowedYears,
          requiredSkills,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error ?? "Failed to create job posting." });
        return;
      }

      const created: RecruiterJobItem = {
        id: data.job.id,
        title: data.job.title,
        description: data.job.description,
        location: data.job.location,
        jobType: data.job.jobType,
        compensation: data.job.compensation,
        deadline: data.job.deadline,
        status: data.job.status,
        minCgpa: data.job.minCgpa,
        maxBacklogs: data.job.maxBacklogs,
        allowedBranches: data.job.allowedBranches,
        allowedYears: data.job.allowedYears,
        requiredSkills: data.job.requiredSkills,
        applicantCount: data.job._count?.applications ?? 0,
      };

      setJobs((prev) => [created, ...prev]);
      setShowCreateForm(false);
      setTitle("");
      setLocation("");
      setCompensation("");
      setDeadline("");
      setDescription("");
      setAllowedBranchesText("");
      setAllowedYearsText("");
      setRequiredSkillsText("");
      setFeedback({ type: "success", text: "Job posting published successfully." });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: "Network error while creating job posting." });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleStatus(job: RecruiterJobItem) {
    const nextStatus = job.status === "OPEN" ? "CLOSED" : "OPEN";
    setFeedback(null);

    try {
      const res = await fetch(`/api/recruiter/jobs/${job.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error ?? "Could not update job status." });
        return;
      }

      setJobs((prev) =>
        prev.map((j) => (j.id === job.id ? { ...j, status: nextStatus } : j)),
      );
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: "Network error while updating job status." });
    }
  }

  async function handleDeleteJob(jobId: string) {
    setFeedback(null);
    try {
      const res = await fetch(`/api/recruiter/jobs/${jobId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json();
        setFeedback({ type: "error", text: data.error ?? "Could not delete job posting." });
        return;
      }

      setJobs((prev) => prev.filter((j) => j.id !== jobId));
      setFeedback({ type: "success", text: "Job posting deleted." });
      showToast("success", "Job posting deleted.");
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: "Network error while deleting job posting." });
    }
  }

  return (
    <div className="space-y-6">
      {!hasProfile && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Complete your{" "}
          <Link href="/recruiter/profile" className="font-semibold underline">
            company profile
          </Link>{" "}
          before publishing job openings.
        </div>
      )}

      {feedback && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          disabled={!hasProfile}
          onClick={() => setShowCreateForm((prev) => !prev)}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50 transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          {showCreateForm ? "Close Form" : "Post New Job"}
        </button>
      </div>

      {showCreateForm && (
        <form
          onSubmit={handleCreateJob}
          className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-6 shadow-sm space-y-4"
        >
          <h2 className="text-lg font-semibold text-slate-900">Publish Job Opening</h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">Job Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Software Development Engineer"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">Location</label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Bengaluru / Hybrid"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">Job Type</label>
              <select
                value={jobType}
                onChange={(e) => setJobType(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="Full-Time">Full-Time</option>
                <option value="Internship">Internship</option>
                <option value="Internship + PPO">Internship + PPO</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Compensation / CTC (optional)
              </label>
              <input
                type="text"
                value={compensation}
                onChange={(e) => setCompensation(e.target.value)}
                placeholder="12 LPA"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Application Deadline
              </label>
              <input
                type="date"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-700">Min CGPA</label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  max={10}
                  value={minCgpa}
                  onChange={(e) => setMinCgpa(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Max Backlogs</label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={maxBacklogs}
                  onChange={(e) => setMaxBacklogs(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Allowed Branches (comma-separated, blank for all)
              </label>
              <input
                type="text"
                value={allowedBranchesText}
                onChange={(e) => setAllowedBranchesText(e.target.value)}
                placeholder="Computer Science & Engineering, IT"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Allowed Graduation Years (comma-separated, blank for all)
              </label>
              <input
                type="text"
                value={allowedYearsText}
                onChange={(e) => setAllowedYearsText(e.target.value)}
                placeholder="2026, 2027"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              Required Skills (comma-separated)
            </label>
            <input
              type="text"
              value={requiredSkillsText}
              onChange={(e) => setRequiredSkillsText(e.target.value)}
              placeholder="TypeScript, React, SQL"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <div>
                <label className="block text-sm font-medium text-slate-700">Job Description</label>
                <p className="text-xs text-slate-500">
                  Enter a job title (and optional skills above), then click Draft with AI to auto-generate.
                </p>
              </div>
              <button
                type="button"
                disabled={draftingAi}
                onClick={handleDraftWithAi}
                className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 hover:bg-teal-100 disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {draftingAi ? "Drafting..." : "Draft with AI"}
              </button>
            </div>
            <textarea
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe responsibilities, selection rounds, and role expectations..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-900 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? "Publishing..." : "Publish Job"}
            </button>
          </div>
        </form>
      )}

      {jobs.length === 0 ? (
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-10 text-center text-sm text-slate-500">
          You haven&apos;t posted any job openings yet.
        </div>
      ) : (
        <div className="space-y-4">
          {jobs.slice((page - 1) * pageSize, page * pageSize).map((job) => (
            <div
              key={job.id}
              className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-6 shadow-sm"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-semibold text-slate-900">{job.title}</h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        STATUS_BADGE[job.status] ?? "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {job.status}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {job.location}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Briefcase className="h-3.5 w-3.5" />
                      {job.jobType} {job.compensation ? `· ${job.compensation}` : ""}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      Deadline: {new Date(job.deadline).toLocaleDateString()}
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                      <Users className="h-3.5 w-3.5" />
                      {job.applicantCount} {job.applicantCount === 1 ? "Applicant" : "Applicants"}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/recruiter/jobs/${job.id}`}
                    className="rounded-lg bg-blue-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800"
                  >
                    View Applicants ({job.applicantCount})
                  </Link>
                  {(job.status === "OPEN" || job.status === "CLOSED") && (
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(job)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      {job.status === "OPEN" ? "Close" : "Reopen"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setEditingJobId((prev) => (prev === job.id ? null : job.id))
                    }
                    title="Edit job"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(job.id)}
                    title="Delete job"
                    className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-600">
                <span className="rounded-md bg-slate-100 px-2 py-1">
                  Min CGPA: {job.minCgpa.toFixed(2)}
                </span>
                <span className="rounded-md bg-slate-100 px-2 py-1">
                  Max Backlogs: {job.maxBacklogs}
                </span>
                {job.allowedBranches.length > 0 && (
                  <span className="rounded-md bg-slate-100 px-2 py-1">
                    Branches: {job.allowedBranches.join(", ")}
                  </span>
                )}
                {job.allowedYears.length > 0 && (
                  <span className="rounded-md bg-slate-100 px-2 py-1">
                    Batches: {job.allowedYears.join(", ")}
                  </span>
                )}
              </div>

              {job.requiredSkills.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {job.requiredSkills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full border border-slate-200 px-2.5 py-0.5 text-xs text-slate-700"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              )}

              {editingJobId === job.id && (
                <JobEditForm
                  job={job}
                  endpoint={`/api/recruiter/jobs/${job.id}`}
                  onCancel={() => setEditingJobId(null)}
                  onSaved={(updated: EditableJobValues) => {
                    setJobs((prev) =>
                      prev.map((j) => (j.id === job.id ? { ...j, ...updated } : j)),
                    );
                    setEditingJobId(null);
                    setFeedback({ type: "success", text: "Job posting updated." });
                    router.refresh();
                  }}
                />
              )}
            </div>
          ))}
        </div>
      )}

      <PaginationControls
        currentPage={page}
        totalItems={jobs.length}
        pageSize={pageSize}
        onPageChange={setPage}
      />

      <ConfirmDialog
        open={Boolean(confirmDeleteId)}
        title="Delete Job Posting"
        description="Are you sure you want to delete this job posting and all its applications?"
        onCancel={() => setConfirmDeleteId(null)}
        onConfirm={() => {
          if (confirmDeleteId) {
            void handleDeleteJob(confirmDeleteId);
          }
          setConfirmDeleteId(null);
        }}
      />
    </div>
  );
}
