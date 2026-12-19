"use client";

import { useState } from "react";

export interface EditableJobValues {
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
}

interface JobEditFormProps {
  job: EditableJobValues;
  endpoint: string;
  onCancel: () => void;
  onSaved: (updated: EditableJobValues) => void;
}

export function JobEditForm({ job, endpoint, onCancel, onSaved }: JobEditFormProps) {
  const [title, setTitle] = useState(job.title);
  const [location, setLocation] = useState(job.location);
  const [jobType, setJobType] = useState(job.jobType);
  const [compensation, setCompensation] = useState(job.compensation ?? "");
  const [deadline, setDeadline] = useState(job.deadline.slice(0, 10));
  const [minCgpa, setMinCgpa] = useState(String(job.minCgpa));
  const [maxBacklogs, setMaxBacklogs] = useState(String(job.maxBacklogs));
  const [allowedBranchesText, setAllowedBranchesText] = useState(
    job.allowedBranches.join(", "),
  );
  const [allowedYearsText, setAllowedYearsText] = useState(job.allowedYears.join(", "));
  const [requiredSkillsText, setRequiredSkillsText] = useState(
    job.requiredSkills.join(", "),
  );
  const [description, setDescription] = useState(job.description);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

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
      const res = await fetch(endpoint, {
        method: "PATCH",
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
        setError(data.error ?? "Failed to update job posting.");
        return;
      }

      onSaved({
        id: data.job.id,
        title: data.job.title,
        description: data.job.description,
        location: data.job.location,
        jobType: data.job.jobType,
        compensation: data.job.compensation,
        deadline: data.job.deadline,
        minCgpa: data.job.minCgpa,
        maxBacklogs: data.job.maxBacklogs,
        allowedBranches: data.job.allowedBranches,
        allowedYears: data.job.allowedYears,
        requiredSkills: data.job.requiredSkills,
      });
    } catch {
      setError("Network error while updating job posting.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900">Edit Job Posting</h3>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-slate-700">Job Title</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">Location</label>
          <input
            type="text"
            required
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">Job Type</label>
          <select
            value={jobType}
            onChange={(e) => setJobType(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
          >
            <option value="Full-Time">Full-Time</option>
            <option value="Internship">Internship</option>
            <option value="Internship + PPO">Internship + PPO</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">Compensation</label>
          <input
            type="text"
            value={compensation}
            onChange={(e) => setCompensation(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">Deadline</label>
          <input
            type="date"
            required
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-medium text-slate-700">Min CGPA</label>
            <input
              type="number"
              step="0.01"
              min={0}
              max={10}
              value={minCgpa}
              onChange={(e) => setMinCgpa(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Max Backlogs</label>
            <input
              type="number"
              min={0}
              max={50}
              value={maxBacklogs}
              onChange={(e) => setMaxBacklogs(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">
            Allowed Branches (comma-separated)
          </label>
          <input
            type="text"
            value={allowedBranchesText}
            onChange={(e) => setAllowedBranchesText(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">
            Allowed Graduation Years (comma-separated)
          </label>
          <input
            type="text"
            value={allowedYearsText}
            onChange={(e) => setAllowedYearsText(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700">
          Required Skills (comma-separated)
        </label>
        <input
          type="text"
          value={requiredSkillsText}
          onChange={(e) => setRequiredSkillsText(e.target.value)}
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700">Description</label>
        <textarea
          rows={3}
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
        />
      </div>

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
        >
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </form>
  );
}
