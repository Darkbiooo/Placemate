"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";

interface InsightsData {
  mode: "ai" | "rule-based";
  executiveSummary: string;
  keyTrends: string[];
  recommendations: string[];
}

export function PlacementInsightsPanel() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [insights, setInsights] = useState<InsightsData | null>(null);

  async function handleGenerate() {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/reports/insights", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to generate placement insights.");
        return;
      }
      setInsights(data as InsightsData);
    } catch {
      setError("Network error while generating placement insights.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-6 shadow-sm space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">AI Placement Insights</h2>
          <p className="text-xs text-slate-600">
            Generate an executive summary of department trends, skill demand, and recommendations.
          </p>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={handleGenerate}
          className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100 disabled:opacity-60 transition-colors cursor-pointer"
        >
          <Sparkles className="h-3.5 w-3.5" />
          {loading ? "Generating Insights..." : insights ? "Refresh AI Insights" : "Generate AI Insights"}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      {insights && (
        <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3 text-sm">
          <div className="flex items-start justify-between gap-2">
            <p className="font-medium text-slate-900">{insights.executiveSummary}</p>
            <span className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-600">
              {insights.mode === "ai" ? "Gemini AI" : "Rule-based"}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
            {insights.keyTrends.length > 0 && (
              <div>
                <p className="font-semibold text-blue-900">Key Trends</p>
                <ul className="mt-1.5 list-disc pl-4 space-y-1 text-slate-700">
                  {insights.keyTrends.map((trend, i) => (
                    <li key={i}>{trend}</li>
                  ))}
                </ul>
              </div>
            )}

            {insights.recommendations.length > 0 && (
              <div>
                <p className="font-semibold text-teal-700">Recommendations</p>
                <ul className="mt-1.5 list-disc pl-4 space-y-1 text-slate-700">
                  {insights.recommendations.map((rec, i) => (
                    <li key={i}>{rec}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
