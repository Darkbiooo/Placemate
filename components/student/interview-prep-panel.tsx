"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";

interface PrepData {
  mode: "ai" | "rule-based";
  technicalQuestions: string[];
  behavioralQuestions: string[];
  prepTips: string[];
}

export function InterviewPrepPanel({ applicationId }: { applicationId: string }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [prep, setPrep] = useState<PrepData | null>(null);

  async function handleGenerate() {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/student/applications/${applicationId}/interview-prep`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to generate interview prep.");
        return;
      }
      setPrep(data as PrepData);
    } catch {
      setError("Network error while generating interview prep.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-4 border-t border-slate-100 pt-3 space-y-3">
      <button
        type="button"
        disabled={loading}
        onClick={handleGenerate}
        className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100 disabled:opacity-60 transition-colors cursor-pointer"
      >
        <Sparkles className="h-3.5 w-3.5" />
        {loading
          ? "Generating Practice Questions..."
          : prep
            ? "Refresh AI Interview Prep"
            : "AI Interview Prep Questions"}
      </button>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      {prep && (
        <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <p className="font-semibold text-slate-900">Tailored Practice Questions</p>
            <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-600">
              {prep.mode === "ai" ? "Gemini AI" : "Rule-based"}
            </span>
          </div>

          {prep.technicalQuestions.length > 0 && (
            <div>
              <p className="font-semibold text-blue-900">Technical Questions</p>
              <ul className="mt-1 list-disc pl-4 space-y-1 text-slate-700">
                {prep.technicalQuestions.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ul>
            </div>
          )}

          {prep.behavioralQuestions.length > 0 && (
            <div>
              <p className="font-semibold text-teal-700">Behavioral Questions</p>
              <ul className="mt-1 list-disc pl-4 space-y-1 text-slate-700">
                {prep.behavioralQuestions.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ul>
            </div>
          )}

          {prep.prepTips.length > 0 && (
            <div>
              <p className="font-semibold text-slate-700">Preparation Tips</p>
              <ul className="mt-1 list-disc pl-4 space-y-1 text-slate-600">
                {prep.prepTips.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
