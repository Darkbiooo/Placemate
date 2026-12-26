"use client";

import { Briefcase, Calendar, CheckCircle2, MapPin, Sparkles, X, XCircle } from "lucide-react";
import { ResumeReviewPanel } from "@/components/student/resume-review-panel";
import type { JobBrowserItem } from "@/components/student/jobs-browser";

interface JobDetailDrawerProps {
  job: JobBrowserItem | null;
  currentStatus: string | null;
  onClose: () => void;
  onStartApply: (jobId: string) => void;
}

export function JobDetailDrawer({
  job,
  currentStatus,
  onClose,
  onStartApply,
}: JobDetailDrawerProps) {
  if (!job) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40" role="dialog" aria-modal="true">
      <div className="h-full w-full max-w-lg overflow-y-auto bg-white p-6 shadow-2xl flex flex-col justify-between">
        <div className="space-y-5">
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">{job.title}</h2>
              <p className="mt-1 text-sm font-medium text-slate-700">
                {job.companyName}
                {job.isVerifiedCompany && (
                  <span className="ml-2 text-xs font-normal text-emerald-600">
                    Verified Recruiter
                  </span>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close details"
              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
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
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                <Sparkles className="h-3 w-3" />
                Skill Match: {job.skillMatch.score}%
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2 text-xs text-slate-600 sm:grid-cols-2">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-slate-400" />
              {job.location}
            </span>
            {job.compensation && (
              <span className="inline-flex items-center gap-1.5">
                <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                {job.compensation}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              Deadline: {new Date(job.deadline).toLocaleDateString()}
            </span>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Role Description
            </h3>
            <p className="mt-2 text-sm text-slate-700 whitespace-pre-line">{job.description}</p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Eligibility Criteria
            </h3>
            <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-700">
              <span className="rounded-md bg-slate-100 px-2.5 py-1">
                Min CGPA: {job.minCgpa.toFixed(2)}
              </span>
              <span className="rounded-md bg-slate-100 px-2.5 py-1">
                Max Backlogs: {job.maxBacklogs}
              </span>
              {job.allowedBranches.length > 0 && (
                <span className="rounded-md bg-slate-100 px-2.5 py-1">
                  Branches: {job.allowedBranches.join(", ")}
                </span>
              )}
              {job.allowedYears.length > 0 && (
                <span className="rounded-md bg-slate-100 px-2.5 py-1">
                  Batches: {job.allowedYears.join(", ")}
                </span>
              )}
            </div>
          </div>

          {job.requiredSkills.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Required Skills
              </h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {job.requiredSkills.map((skill) => {
                  const matched = job.skillMatch.matchedSkills.includes(skill);
                  return (
                    <span
                      key={skill}
                      className={`rounded-full border px-2.5 py-0.5 text-xs ${
                        matched
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-slate-200 text-slate-700"
                      }`}
                    >
                      {skill}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {!job.eligible && job.eligibilityReasons.length > 0 && (
            <div className="rounded-lg border border-red-100 bg-red-50/70 px-3 py-2 text-xs text-red-700">
              {job.eligibilityReasons.join(" ")}
            </div>
          )}

          <div className="border-t border-slate-100 pt-4">
            <ResumeReviewPanel jobId={job.id} buttonLabel="AI Resume Fit & Tailoring Tips" />
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Close
          </button>
          {currentStatus ? (
            <span className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700">
              Status: {currentStatus}
            </span>
          ) : (
            <button
              type="button"
              disabled={!job.eligible}
              onClick={() => {
                onClose();
                onStartApply(job.id);
              }}
              className="rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 cursor-pointer"
            >
              Apply Now
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
