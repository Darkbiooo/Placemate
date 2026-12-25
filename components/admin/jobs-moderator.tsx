"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Briefcase, Calendar, MapPin, Pencil, Trash2, Users } from "lucide-react";
import { JobEditForm, type EditableJobValues } from "@/components/shared/job-edit-form";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { useToast } from "@/components/ui/toast-provider";

export type AdminJobStatus = "PENDING_APPROVAL" | "OPEN" | "CLOSED" | "REJECTED";

export interface AdminJobItem {
  id: string;
  title: string;
  description: string;
  companyName: string;
  isVerifiedCompany: boolean;
  location: string;
  jobType: string;
  compensation: string | null;
  deadline: string;
  status: AdminJobStatus;
  minCgpa: number;
  maxBacklogs: number;
  allowedBranches: string[];
  allowedYears: number[];
  requiredSkills: string[];
  applicantCount: number;
}

const STATUS_BADGE: Record<AdminJobStatus, string> = {
  PENDING_APPROVAL: "bg-amber-50 text-amber-700",
  OPEN: "bg-emerald-50 text-emerald-700",
  CLOSED: "bg-slate-100 text-slate-700",
  REJECTED: "bg-red-50 text-red-700",
};

export function JobsModerator({ initialJobs }: { initialJobs: AdminJobItem[] }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [jobs, setJobs] = useState<AdminJobItem[]>(initialJobs);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null,
  );

  const filtered = useMemo(
    () => jobs.filter((j) => (statusFilter === "ALL" ? true : j.status === statusFilter)),
    [jobs, statusFilter],
  );

  async function handleStatusChange(jobId: string, status: AdminJobStatus) {
    setBusyId(jobId);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/jobs/${jobId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error ?? "Failed to update job status." });
        return;
      }

      setJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, status } : j)));
      setFeedback({ type: "success", text: `Job status updated to ${status}.` });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: "Network error while updating job status." });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(jobId: string) {
    setBusyId(jobId);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/jobs/${jobId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json();
        setFeedback({ type: "error", text: data.error ?? "Failed to delete job." });
        return;
      }

      setJobs((prev) => prev.filter((j) => j.id !== jobId));
      setFeedback({ type: "success", text: "Job posting deleted." });
      showToast("success", "Job posting deleted.");
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: "Network error while deleting job." });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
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

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/90 p-4 shadow-sm">
        <p className="text-sm font-medium text-slate-700">
          Showing {filtered.length} of {jobs.length} job postings
        </p>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700"
        >
          <option value="ALL">All Statuses</option>
          <option value="PENDING_APPROVAL">Pending Approval</option>
          <option value="OPEN">Open</option>
          <option value="CLOSED">Closed</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-10 text-center text-sm text-slate-500">
          No job postings match this filter.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.slice((page - 1) * pageSize, page * pageSize).map((job) => (
            <div
              key={job.id}
              className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-6 shadow-sm"
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold text-slate-900">{job.title}</h2>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        STATUS_BADGE[job.status]
                      }`}
                    >
                      {job.status}
                    </span>
                  </div>

                  <p className="mt-1 text-sm font-medium text-slate-700">
                    {job.companyName}
                    {!job.isVerifiedCompany && (
                      <span className="ml-2 text-xs font-normal text-amber-600">
                        (Unverified Recruiter)
                      </span>
                    )}
                  </p>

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
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" />
                      {job.applicantCount} Applicants
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-slate-500">
                    Min CGPA: {job.minCgpa.toFixed(2)} · Max Backlogs: {job.maxBacklogs}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {job.status !== "OPEN" && (
                    <button
                      type="button"
                      disabled={busyId === job.id}
                      onClick={() => handleStatusChange(job.id, "OPEN")}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                    >
                      Approve / Open
                    </button>
                  )}
                  {job.status !== "CLOSED" && (
                    <button
                      type="button"
                      disabled={busyId === job.id}
                      onClick={() => handleStatusChange(job.id, "CLOSED")}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                    >
                      Close
                    </button>
                  )}
                  {job.status !== "REJECTED" && (
                    <button
                      type="button"
                      disabled={busyId === job.id}
                      onClick={() => handleStatusChange(job.id, "REJECTED")}
                      className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50 cursor-pointer"
                    >
                      Reject
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyId === job.id}
                    onClick={() =>
                      setEditingJobId((prev) => (prev === job.id ? null : job.id))
                    }
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={busyId === job.id}
                    onClick={() => setConfirmDeleteId(job.id)}
                    title="Delete job posting"
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-50 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {editingJobId === job.id && (
                <JobEditForm
                  job={job}
                  endpoint={`/api/admin/jobs/${job.id}`}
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
        totalItems={filtered.length}
        pageSize={pageSize}
        onPageChange={setPage}
      />

      <ConfirmDialog
        open={Boolean(confirmDeleteId)}
        title="Delete Job Posting"
        description="Are you sure you want to permanently delete this job posting?"
        onCancel={() => setConfirmDeleteId(null)}
        onConfirm={() => {
          if (confirmDeleteId) {
            void handleDelete(confirmDeleteId);
          }
          setConfirmDeleteId(null);
        }}
      />
    </div>
  );
}
