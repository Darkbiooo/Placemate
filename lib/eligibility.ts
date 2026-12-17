export interface EligibilityStudent {
  cgpa: number | string | { toString(): string };
  backlogs: number;
  department: string;
  graduationYear: number;
}

export interface EligibilityJob {
  status: string;
  deadline: Date | string;
  minCgpa: number | string | { toString(): string };
  maxBacklogs: number;
  allowedBranches: string[];
  allowedYears: number[];
}

export interface EligibilityResult {
  eligible: boolean;
  reasons: string[];
}

/**
 * Evaluates whether a student meets all configured academic and status criteria for a job.
 */
export function checkJobEligibility(
  student: EligibilityStudent | null | undefined,
  job: EligibilityJob,
  now: Date = new Date(),
): EligibilityResult {
  const reasons: string[] = [];

  if (job.status !== "OPEN") {
    reasons.push("This job is not currently open for applications.");
  }

  const deadlineDate = typeof job.deadline === "string" ? new Date(job.deadline) : job.deadline;
  if (deadlineDate < now) {
    reasons.push("The application deadline has passed.");
  }

  if (!student) {
    reasons.push("Complete your student profile before applying.");
    return { eligible: false, reasons };
  }

  const studentCgpa = Number(student.cgpa.toString());
  const minCgpa = Number(job.minCgpa.toString());
  if (studentCgpa < minCgpa) {
    reasons.push(`Minimum CGPA required is ${minCgpa.toFixed(2)} (yours: ${studentCgpa.toFixed(2)}).`);
  }

  if (student.backlogs > job.maxBacklogs) {
    reasons.push(`Maximum allowed backlogs is ${job.maxBacklogs} (yours: ${student.backlogs}).`);
  }

  if (job.allowedBranches.length > 0) {
    const normalizedDept = student.department.trim().toLowerCase();
    const matchesBranch = job.allowedBranches.some(
      (branch) => branch.trim().toLowerCase() === normalizedDept,
    );
    if (!matchesBranch) {
      reasons.push(`Restricted to branches: ${job.allowedBranches.join(", ")}.`);
    }
  }

  if (job.allowedYears.length > 0 && !job.allowedYears.includes(student.graduationYear)) {
    reasons.push(`Restricted to graduation years: ${job.allowedYears.join(", ")}.`);
  }

  return {
    eligible: reasons.length === 0,
    reasons,
  };
}
