"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";

interface ReviewResult {
  mode: "ai" | "rule-based";
  summary: string;
  strengths: string[];
  gaps: string[];
  improvements: string[];
}

export function ResumeReviewPanel({
  resumeId,
  jobId,
  buttonLabel = "AI Resume Review",
}: {
  resumeId?: string;
  jobId?: string;
  buttonLabel?: string;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [review, setReview] = useState<ReviewResult | null>(null);

  async function handleAnalyze() {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/student/resume-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeId, jobId }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to review resume.");
        return;
      }

      setReview(data as ReviewResult);
    } catch {
      setError("Network error while analyzing resume.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        disabled={loading}
        onClick={handleAnalyze}
        className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100 disabled:opacity-60 transition-colors cursor-pointer"
      >
        <Sparkles className="h-3.5 w-3.5" />
        {loading ? "Analyzing Resume..." : buttonLabel}
      </button>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      {review && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <p className="font-semibold text-slate-900">{review.summary}</p>
            <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600 border border-slate-200">
              {review.mode === "ai" ? "Gemini AI" : "Rule-based"}
            </span>
          </div>

          {review.strengths.length > 0 && (
            <div>
              <p className="font-semibold text-emerald-700">Strengths</p>
              <ul className="mt-1 list-disc pl-4 space-y-1 text-slate-700">
                {review.strengths.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {review.gaps.length > 0 && (
            <div>
              <p className="font-semibold text-amber-700">Gaps / Missing Keywords</p>
              <ul className="mt-1 list-disc pl-4 space-y-1 text-slate-700">
                {review.gaps.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {review.improvements.length > 0 && (
            <div>
              <p className="font-semibold text-blue-900">Recommended Improvements</p>
              <ul className="mt-1 list-disc pl-4 space-y-1 text-slate-700">
                {review.improvements.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
