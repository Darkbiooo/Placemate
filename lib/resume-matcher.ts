import { readFile } from "node:fs/promises";
import path from "node:path";
import { inflateSync } from "node:zlib";

export interface SkillMatchResult {
  score: number;
  matchedSkills: string[];
  missingSkills: string[];
  hasResumeText: boolean;
}

/**
 * Extracts readable text from a PDF buffer by decompressing FlateDecode streams
 * and collecting PDF text literals.
 */
export function extractTextFromPdfBuffer(buffer: Buffer): string {
  const raw = buffer.toString("latin1");
  const chunks: string[] = [];

  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match: RegExpExecArray | null;

  while ((match = streamRegex.exec(raw)) !== null) {
    const streamBytes = Buffer.from(match[1], "latin1");
    let decoded = "";

    try {
      decoded = inflateSync(streamBytes).toString("latin1");
    } catch {
      decoded = match[1];
    }

    const literalRegex = /\(([^()\\]*(?:\\.[^()\\]*)*)\)/g;
    let lit: RegExpExecArray | null;
    while ((lit = literalRegex.exec(decoded)) !== null) {
      const cleaned = lit[1]
        .replace(/\\n/g, " ")
        .replace(/\\r/g, " ")
        .replace(/\\t/g, " ")
        .replace(/\\\(/g, "(")
        .replace(/\\\)/g, ")")
        .replace(/\\\\/g, "\\");
      if (/[a-zA-Z0-9]/.test(cleaned)) {
        chunks.push(cleaned);
      }
    }
  }

  return chunks.join(" ").replace(/\s+/g, " ").trim();
}

/**
 * Reads a stored resume PDF from private storage (or legacy public path) and extracts text.
 */
export async function readResumeText(storageKey: string | null | undefined): Promise<string> {
  if (!storageKey) return "";

  const privatePath = path.join(process.cwd(), "storage", "resumes", storageKey);
  const legacyPublicPath = path.join(
    process.cwd(),
    "public",
    "uploads",
    "resumes",
    storageKey,
  );

  let buffer: Buffer;
  try {
    buffer = await readFile(privatePath);
  } catch {
    try {
      buffer = await readFile(legacyPublicPath);
    } catch {
      return "";
    }
  }

  return extractTextFromPdfBuffer(buffer);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function textContainsSkill(haystackLower: string, skill: string): boolean {
  const normalized = skill.trim().toLowerCase();
  if (!normalized) return false;
  const pattern = new RegExp(`(^|[^a-z0-9])${escapeRegExp(normalized)}([^a-z0-9]|$)`, "i");
  return pattern.test(haystackLower);
}

/**
 * Matches job requiredSkills against a student's profile skills and extracted resume text.
 */
export function computeSkillMatch(params: {
  requiredSkills: string[];
  studentSkills: string[];
  resumeText: string;
}): SkillMatchResult {
  const { requiredSkills, studentSkills, resumeText } = params;

  if (requiredSkills.length === 0) {
    return {
      score: 100,
      matchedSkills: [],
      missingSkills: [],
      hasResumeText: resumeText.length > 0,
    };
  }

  const normalizedStudentSkills = new Set(
    studentSkills.map((s) => s.trim().toLowerCase()).filter(Boolean),
  );
  const resumeLower = resumeText.toLowerCase();

  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const skill of requiredSkills) {
    const inProfile = normalizedStudentSkills.has(skill.trim().toLowerCase());
    const inResume = resumeLower.length > 0 && textContainsSkill(resumeLower, skill);

    if (inProfile || inResume) {
      matchedSkills.push(skill);
    } else {
      missingSkills.push(skill);
    }
  }

  const score = Math.round((matchedSkills.length / requiredSkills.length) * 100);

  return {
    score,
    matchedSkills,
    missingSkills,
    hasResumeText: resumeText.length > 0,
  };
}
