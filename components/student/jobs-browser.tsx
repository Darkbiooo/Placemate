"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Briefcase, Calendar, CheckCircle2, MapPin, Search, Sparkles, XCircle } from "lucide-react";
import { JobDetailDrawer } from "@/components/ui/job-detail-drawer";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { useToast } from "@/components/ui/toast-provider";
import type { SkillMatchResult } from "@/lib/resume-matcher";

export interface JobBrowserItem {
  id: string;
  title: string;
  description: string;
  location: string;
  jobType: string;
  compensation: string | null;
  deadline: string;
  minCgpa: number;
  maxBacklogs: number;
  allowedBranches: string[];
  allowedYears: number[];
  requiredSkills: string[];
  companyName: string;
  isVerifiedCompany: boolean;
  eligible: boolean;
  eligibilityReasons: string[];
  applicationStatus: string | null;
  skillMatch: SkillMatchResult;
}

export interface ResumeOption {
  id: string;
  fileName: string;
  isPrimary: boolean;
}

interface JobsBrowserProps {
  jobs: JobBrowserItem[];
  resumes: ResumeOption[];
  hasProfile: boolean;
}

export function JobsBrowser({ jobs, resumes, hasProfile }: JobsBrowserProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const [search, setSearch] = useState("");
  const [jobTypeFilter, setJobTypeFilter] = useState("ALL");
  const [eligibleOnly, setEligibleOnly] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [detailJob, setDetailJob] = useState<JobBrowserItem | null>(null);

  const [applyingJobId, setApplyingJobId] = useState<string | null>(null);
  const [selectedResumeId, setSelectedResumeId] = useState<string>(
    resumes.find((r) => r.isPrimary)?.id ?? resumes[0]?.id ?? "",
  );
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [appliedMap, setAppliedMap] = useState<Record<string, string>>({});

  const jobTypes = useMemo(() => {
    const types = new Set(jobs.map((j) => j.jobType));
    return Array.from(types);
  }, [jobs]);

  const filteredJobs = useMemo(() => {
    const query = search.trim().toLowerCase();
    return jobs.filter((job) => {
      if (eligibleOnly && !job.eligible) return false;
      if (jobTypeFilter !== "ALL" && job.jobType !== jobTypeFilter) return false;
      if (!query) return true;

      return (
        job.title.toLowerCase().includes(query) ||
        job.companyName.toLowerCase().includes(query) ||
        job.location.toLowerCase().includes(query) ||
        job.requiredSkills.some((s) => s.toLowerCase().includes(query))
      );
    });
  }, [jobs, search, jobTypeFilter, eligibleOnly]);

  const paginatedJobs = useMemo(
    () => filteredJobs.slice((page - 1) * pageSize, page * pageSize),
    [filteredJobs, page],
  );

  async function handleApply(jobId: string) {
    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/student/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId,
          resumeId: selectedResumeId || null,
          notes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        const msg = data.error ?? "Could not submit application.";
        setFeedback({ type: "error", text: msg });
        showToast("error", msg);
        return;
      }

      setAppliedMap((prev) => ({ ...prev, [jobId]: "APPLIED" }));
      setApplyingJobId(null);
      setNotes("");
      setFeedback({ type: "success", text: "Application submitted successfully." });
      showToast("success", "Application submitted successfully.");
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: "Network error while submitting application." });
      showToast("error", "Network error while submitting application.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {!hasProfile && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Your student profile is incomplete.{" "}
          <Link href="/student/profile" className="font-semibold underline">
            Complete your profile
          </Link>{" "}
          to check eligibility and apply for jobs.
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

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-slate-50/90 p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by role, company, location, or skill..."
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm text-slate-900 focus:border-blue-900 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={jobTypeFilter}
            onChange={(e) => {
              setJobTypeFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-900 focus:outline-none"
          >
            <option value="ALL">All Job Types</option>
            {jobTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={eligibleOnly}
              onChange={(e) => {
                setEligibleOnly(e.target.checked);
                setPage(1);
              }}
              className="h-4 w-4 rounded border-slate-300 text-slate-900"
            />
            Eligible only
          </label>
        </div>
      </div>

      {filteredJobs.length === 0 ? (
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-10 text-center text-sm text-slate-500">
          No matching open jobs found.
        </div>
      ) : (
        <div className="space-y-4">
          {paginatedJobs.map((job) => {
            const currentStatus = appliedMap[job.id] ?? job.applicationStatus;
            const isApplying = applyingJobId === job.id;

            return (
              <div
                key={job.id}
                className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-6 shadow-sm"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-semibold text-slate-900">{job.title}</h2>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {job.jobType}
                      </span>
                      {job.eligible ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Eligible
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700">
                          <XCircle className="h-3.5 w-3.5" />
                          Not Eligible
                        </span>
                      )}
                      {job.requiredSkills.length > 0 && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            job.skillMatch.score >= 70
                              ? "bg-emerald-50 text-emerald-700"
                              : job.skillMatch.score >= 40
                                ? "bg-amber-50 text-amber-700"
                                : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          <Sparkles className="h-3 w-3" />
                          Skill Match: {job.skillMatch.score}%
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-sm font-medium text-slate-700">
                      {job.companyName}
                      {job.isVerifiedCompany && (
                        <span className="ml-2 text-xs font-normal text-emerald-600">
                          Verified Recruiter
                        </span>
                      )}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {job.location}
                      </span>
                      {job.compensation && (
                        <span className="inline-flex items-center gap-1">
                          <Briefcase className="h-3.5 w-3.5" />
                          {job.compensation}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        Deadline: {new Date(job.deadline).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setDetailJob(job)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      View Details
                    </button>
                    {currentStatus ? (
                      <span className="inline-flex rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700">
                        Status: {currentStatus}
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!job.eligible}
                        onClick={() => setApplyingJobId(isApplying ? null : job.id)}
                        className="rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 transition-colors cursor-pointer"
                      >
                        {isApplying ? "Cancel" : "Apply Now"}
                      </button>
                    )}
                  </div>
                </div>

                <p className="mt-4 text-sm text-slate-600 line-clamp-2">{job.description}</p>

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

                {!job.eligible && job.eligibilityReasons.length > 0 && (
                  <div className="mt-4 rounded-lg border border-red-100 bg-red-50/70 px-3 py-2 text-xs text-red-700">
                    {job.eligibilityReasons.join(" ")}
                  </div>
                )}

                {isApplying && (
                  <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        Select Resume
                      </label>
                      {resumes.length === 0 ? (
                        <p className="mt-1 text-xs text-slate-500">
                          No resume uploaded. You can{" "}
                          <Link href="/student/profile" className="underline font-medium">
                            upload one in your profile
                          </Link>{" "}
                          or apply without a resume.
                        </p>
                      ) : (
                        <select
                          value={selectedResumeId}
                          onChange={(e) => setSelectedResumeId(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                        >
                          {resumes.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.fileName} {r.isPrimary ? "(Primary)" : ""}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        Optional Note to Recruiter
                      </label>
                      <textarea
                        rows={2}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Highlight relevant projects or availability..."
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                      />
                    </div>

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setApplyingJobId(null)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleApply(job.id)}
                        className="rounded-lg bg-blue-900 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
                      >
                        {submitting ? "Submitting..." : "Confirm Application"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <PaginationControls
        currentPage={page}
        totalItems={filteredJobs.length}
        pageSize={pageSize}
        onPageChange={setPage}
      />

      <JobDetailDrawer
        job={detailJob}
        currentStatus={detailJob ? (appliedMap[detailJob.id] ?? detailJob.applicationStatus) : null}
        onClose={() => setDetailJob(null)}
        onStartApply={(jobId) => setApplyingJobId(jobId)}
      />
    </div>
  );
}
