import type { ApplicationStatus } from "@prisma/client";
import { Check, X } from "lucide-react";

const PIPELINE_STAGES: { key: ApplicationStatus; label: string }[] = [
  { key: "APPLIED", label: "Applied" },
  { key: "SHORTLISTED", label: "Shortlisted" },
  { key: "INTERVIEW", label: "Interview" },
  { key: "SELECTED", label: "Selected" },
];

export function ApplicationStageStepper({
  status,
  historyStatuses,
}: {
  status: ApplicationStatus;
  historyStatuses: ApplicationStatus[];
}) {
  if (status === "REJECTED") {
    const reachedIndex = Math.max(
      0,
      ...historyStatuses
        .map((s) => PIPELINE_STAGES.findIndex((p) => p.key === s))
        .filter((idx) => idx >= 0),
    );

    return (
      <div className="mt-4 rounded-lg border border-red-100 bg-red-50/60 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {PIPELINE_STAGES.slice(0, reachedIndex + 1).map((stage) => (
            <span
              key={stage.key}
              className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-medium text-slate-700 border border-slate-200"
            >
              <Check className="h-3 w-3 text-slate-500" />
              {stage.label}
            </span>
          ))}
          <span className="text-slate-400">→</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-1 font-semibold text-white">
            <X className="h-3 w-3" />
            Rejected
          </span>
        </div>
      </div>
    );
  }

  const currentIndex = PIPELINE_STAGES.findIndex((s) => s.key === status);

  return (
    <div className="mt-4">
      <div className="grid grid-cols-4 gap-2">
        {PIPELINE_STAGES.map((stage, idx) => {
          const isCompleted = idx < currentIndex || (status === "SELECTED" && idx === currentIndex);
          const isCurrent = idx === currentIndex && status !== "SELECTED";

          return (
            <div key={stage.key} className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                    isCompleted
                      ? "bg-emerald-600 text-white"
                      : isCurrent
                        ? "bg-blue-900 text-white ring-4 ring-slate-200"
                        : "bg-slate-200 text-slate-500"
                  }`}
                >
                  {isCompleted ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                </span>
                <div
                  className={`h-1 flex-1 rounded-full ${
                    idx === PIPELINE_STAGES.length - 1
                      ? "bg-transparent"
                      : idx < currentIndex
                        ? "bg-emerald-600"
                        : "bg-slate-200"
                  }`}
                />
              </div>
              <span
                className={`text-xs font-medium ${
                  isCompleted
                    ? "text-emerald-700"
                    : isCurrent
                      ? "text-slate-900 font-semibold"
                      : "text-slate-400"
                }`}
              >
                {stage.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
