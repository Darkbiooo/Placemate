"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, Sparkles } from "lucide-react";
import { PaginationControls } from "@/components/ui/pagination-controls";
import type { SkillMatchResult } from "@/lib/resume-matcher";

export type ApplicationStage =
  | "APPLIED"
  | "SHORTLISTED"
  | "INTERVIEW"
  | "SELECTED"
  | "REJECTED";

export interface ApplicantItem {
  applicationId: string;
  status: ApplicationStage;
  appliedAt: string;
  notes: string | null;
  studentName: string;
  studentEmail: string;
  rollNo: string;
  department: string;
  course: string;
  graduationYear: number;
  cgpa: number;
  backlogs: number;
  skills: string[];
  resumeFileName: string | null;
  resumeFileUrl: string | null;
  skillMatch: SkillMatchResult;
}

const STAGE_STYLES: Record<ApplicationStage, string> = {
  APPLIED: "bg-slate-100 text-slate-700",
  SHORTLISTED: "bg-blue-50 text-blue-700",
  INTERVIEW: "bg-amber-50 text-amber-700",
  SELECTED: "bg-emerald-50 text-emerald-700",
  REJECTED: "bg-red-50 text-red-700",
};

const STAGES: ApplicationStage[] = [
  "APPLIED",
  "SHORTLISTED",
  "INTERVIEW",
  "SELECTED",
  "REJECTED",
];

interface FitSummaryState {
  mode: "ai" | "rule-based";
  summary: string;
  highlights: string[];
  concerns: string[];
}

export function ApplicantsManager({
  initialApplicants,
}: {
  initialApplicants: ApplicantItem[];
}) {
  const router = useRouter();
  const [applicants, setApplicants] = useState<ApplicantItem[]>(initialApplicants);
  const [stageFilter, setStageFilter] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<"NEWEST" | "MATCH">("NEWEST");
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [remarksMap, setRemarksMap] = useState<Record<string, string>>({});
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [fitLoadingId, setFitLoadingId] = useState<string | null>(null);
  const [fitMap, setFitMap] = useState<Record<string, FitSummaryState>>({});
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null,
  );

  const filtered = useMemo(() => {
    const list = applicants.filter((a) =>
      stageFilter === "ALL" ? true : a.status === stageFilter,
    );
    if (sortBy === "MATCH") {
      return [...list].sort((a, b) => b.skillMatch.score - a.skillMatch.score);
    }
    return list;
  }, [applicants, stageFilter, sortBy]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  async function handleGenerateFitSummary(applicationId: string) {
    setFitLoadingId(applicationId);
    setFeedback(null);

    try {
      const res = await fetch(`/api/recruiter/applications/${applicationId}/fit-summary`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error ?? "Failed to generate AI fit summary." });
        return;
      }
      setFitMap((prev) => ({ ...prev, [applicationId]: data as FitSummaryState }));
    } catch {
      setFeedback({ type: "error", text: "Network error while generating fit summary." });
    } finally {
      setFitLoadingId(null);
    }
  }

  async function handleStageUpdate(applicationId: string, nextStatus: ApplicationStage) {
    setUpdatingId(applicationId);
    setFeedback(null);

    try {
      const res = await fetch(`/api/recruiter/applications/${applicationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: nextStatus,
          remarks: remarksMap[applicationId] ?? "",
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error ?? "Failed to update stage." });
        return;
      }

      setApplicants((prev) =>
        prev.map((a) =>
          a.applicationId === applicationId ? { ...a, status: nextStatus } : a,
        ),
      );
      setRemarksMap((prev) => ({ ...prev, [applicationId]: "" }));
      setFeedback({ type: "success", text: `Updated applicant stage to ${nextStatus}.` });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: "Network error while updating applicant stage." });
    } finally {
      setUpdatingId(null);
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
          Showing {filtered.length} of {applicants.length} applicants
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as "NEWEST" | "MATCH");
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700"
          >
            <option value="NEWEST">Sort: Newest</option>
            <option value="MATCH">Sort: Highest Skill Match</option>
          </select>

          <select
            value={stageFilter}
            onChange={(e) => {
              setStageFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700"
          >
            <option value="ALL">All Stages</option>
            {STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {stage}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-10 text-center text-sm text-slate-500">
          No applicants in this stage yet.
        </div>
      ) : (
        <div className="space-y-4">
          {paginated.map((app) => (
            <div
              key={app.applicationId}
              className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-6 shadow-sm"
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-slate-900">{app.studentName}</h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        STAGE_STYLES[app.status]
                      }`}
                    >
                      {app.status}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        app.skillMatch.score >= 70
                          ? "bg-emerald-50 text-emerald-700"
                          : app.skillMatch.score >= 40
                            ? "bg-amber-50 text-amber-700"
                            : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      <Sparkles className="h-3 w-3" />
                      Skill Match: {app.skillMatch.score}%
                    </span>
                  </div>

                  <p className="text-xs text-slate-600">
                    {app.studentEmail} · Roll No: {app.rollNo} · {app.course} ({app.department},{" "}
                    {app.graduationYear})
                  </p>

                  <div className="flex flex-wrap gap-2 text-xs text-slate-700">
                    <span className="rounded-md bg-slate-100 px-2 py-1">
                      CGPA: {app.cgpa.toFixed(2)}
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-1">
                      Backlogs: {app.backlogs}
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-1">
                      Applied: {new Date(app.appliedAt).toLocaleDateString()}
                    </span>
                  </div>

                  {app.skills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {app.skills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-full border border-slate-200 px-2.5 py-0.5 text-xs text-slate-600"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}

                  {(app.skillMatch.matchedSkills.length > 0 ||
                    app.skillMatch.missingSkills.length > 0) && (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                      {app.skillMatch.matchedSkills.length > 0 && (
                        <p className="text-emerald-700">
                          <span className="font-medium">Matched skills:</span>{" "}
                          {app.skillMatch.matchedSkills.join(", ")}
                        </p>
                      )}
                      {app.skillMatch.missingSkills.length > 0 && (
                        <p className="text-slate-500 mt-0.5">
                          <span className="font-medium">Missing required skills:</span>{" "}
                          {app.skillMatch.missingSkills.join(", ")}
                        </p>
                      )}
                    </div>
                  )}

                  {app.resumeFileUrl && (
                    <div className="pt-1">
                      <a
                        href={app.resumeFileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-900 underline hover:text-slate-700"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        View Resume ({app.resumeFileName})
                      </a>
                    </div>
                  )}

                  {app.notes && (
                    <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                      <span className="font-medium text-slate-700">Applicant note:</span>{" "}
                      {app.notes}
                    </p>
                  )}

                  <div className="pt-1">
                    <button
                      type="button"
                      disabled={fitLoadingId === app.applicationId}
                      onClick={() => handleGenerateFitSummary(app.applicationId)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100 disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {fitLoadingId === app.applicationId
                        ? "Generating Fit Summary..."
                        : fitMap[app.applicationId]
                          ? "Refresh AI Fit Summary"
                          : "AI Fit Summary"}
                    </button>

                    {fitMap[app.applicationId] && (
                      <div className="mt-2 rounded-lg border border-slate-200 bg-white p-3 text-xs space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-medium text-slate-900">
                            {fitMap[app.applicationId].summary}
                          </p>
                          <span className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                            {fitMap[app.applicationId].mode === "ai" ? "Gemini AI" : "Rule-based"}
                          </span>
                        </div>
                        {fitMap[app.applicationId].highlights.length > 0 && (
                          <ul className="list-disc pl-4 space-y-0.5 text-emerald-700">
                            {fitMap[app.applicationId].highlights.map((h, i) => (
                              <li key={i}>{h}</li>
                            ))}
                          </ul>
                        )}
                        {fitMap[app.applicationId].concerns.length > 0 && (
                          <ul className="list-disc pl-4 space-y-0.5 text-amber-700">
                            {fitMap[app.applicationId].concerns.map((c, i) => (
                              <li key={i}>{c}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-2 sm:min-w-64">
                  <label className="text-xs font-medium text-slate-700">
                    Update Recruitment Stage
                  </label>
                  <input
                    type="text"
                    value={remarksMap[app.applicationId] ?? ""}
                    onChange={(e) =>
                      setRemarksMap((prev) => ({
                        ...prev,
                        [app.applicationId]: e.target.value,
                      }))
                    }
                    placeholder="Optional remarks (e.g. Round 1 cleared)"
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {STAGES.map((stage) => (
                      <button
                        key={stage}
                        type="button"
                        disabled={updatingId === app.applicationId || app.status === stage}
                        onClick={() => handleStageUpdate(app.applicationId, stage)}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                          app.status === stage
                            ? "bg-blue-900 text-white"
                            : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                        }`}
                      >
                        {stage}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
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
    </div>
  );
}
