import { describe, expect, it } from "vitest";
import { checkJobEligibility } from "@/lib/eligibility";

const now = new Date("2026-12-20T00:00:00Z");

const baseStudent = {
  cgpa: 8.5,
  backlogs: 0,
  department: "Computer Science & Engineering",
  graduationYear: 2027,
};

const baseJob = {
  status: "OPEN",
  deadline: new Date("2026-12-30T00:00:00Z"),
  minCgpa: 7.5,
  maxBacklogs: 1,
  allowedBranches: ["Computer Science & Engineering", "IT"],
  allowedYears: [2027],
};

describe("checkJobEligibility", () => {
  it("returns eligible when student meets all criteria", () => {
    const result = checkJobEligibility(baseStudent, baseJob, now);
    expect(result.eligible).toBe(true);
    expect(result.reasons).toEqual([]);
  });

  it("rejects when job is not OPEN", () => {
    const result = checkJobEligibility(baseStudent, { ...baseJob, status: "CLOSED" }, now);
    expect(result.eligible).toBe(false);
    expect(result.reasons).toContain("This job is not currently open for applications.");
  });

  it("rejects when application deadline has passed", () => {
    const result = checkJobEligibility(
      baseStudent,
      { ...baseJob, deadline: new Date("2026-12-19T00:00:00Z") },
      now,
    );
    expect(result.eligible).toBe(false);
    expect(result.reasons).toContain("The application deadline has passed.");
  });

  it("rejects when student profile is missing", () => {
    const result = checkJobEligibility(null, baseJob, now);
    expect(result.eligible).toBe(false);
    expect(result.reasons).toContain("Complete your student profile before applying.");
  });

  it("rejects when student CGPA is below minimum", () => {
    const result = checkJobEligibility({ ...baseStudent, cgpa: 7.0 }, baseJob, now);
    expect(result.eligible).toBe(false);
    expect(result.reasons[0]).toContain("Minimum CGPA required is 7.50");
  });

  it("rejects when student backlogs exceed maximum", () => {
    const result = checkJobEligibility({ ...baseStudent, backlogs: 2 }, baseJob, now);
    expect(result.eligible).toBe(false);
    expect(result.reasons[0]).toContain("Maximum allowed backlogs is 1");
  });

  it("matches allowed branches case-insensitively", () => {
    const result = checkJobEligibility(
      { ...baseStudent, department: "  computer science & engineering " },
      baseJob,
      now,
    );
    expect(result.eligible).toBe(true);
  });

  it("rejects when branch or graduation year is not in allowed lists", () => {
    const result = checkJobEligibility(
      { ...baseStudent, department: "Mechanical", graduationYear: 2028 },
      baseJob,
      now,
    );
    expect(result.eligible).toBe(false);
    expect(result.reasons).toHaveLength(2);
  });

  it("allows any branch or year when allowed lists are empty", () => {
    const result = checkJobEligibility(
      { ...baseStudent, department: "Mechanical", graduationYear: 2028 },
      { ...baseJob, allowedBranches: [], allowedYears: [] },
      now,
    );
    expect(result.eligible).toBe(true);
  });
});
