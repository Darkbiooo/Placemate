import { deflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { computeSkillMatch, extractTextFromPdfBuffer } from "@/lib/resume-matcher";

describe("computeSkillMatch", () => {
  it("returns 100% when job has no required skills", () => {
    const result = computeSkillMatch({
      requiredSkills: [],
      studentSkills: ["TypeScript"],
      resumeText: "",
    });
    expect(result.score).toBe(100);
    expect(result.matchedSkills).toEqual([]);
    expect(result.missingSkills).toEqual([]);
  });

  it("combines student profile skills and extracted resume text", () => {
    const result = computeSkillMatch({
      requiredSkills: ["TypeScript", "Docker", "Kubernetes"],
      studentSkills: ["TypeScript"],
      resumeText: "Built microservices using Docker and PostgreSQL.",
    });

    expect(result.score).toBe(67);
    expect(result.matchedSkills).toEqual(["TypeScript", "Docker"]);
    expect(result.missingSkills).toEqual(["Kubernetes"]);
    expect(result.hasResumeText).toBe(true);
  });

  it("matches skills case-insensitively with word boundaries", () => {
    const result = computeSkillMatch({
      requiredSkills: ["React", "Go"],
      studentSkills: [],
      resumeText: "Developed frontend with react. Did not use Google tools.",
    });

    expect(result.matchedSkills).toEqual(["React"]);
    expect(result.missingSkills).toEqual(["Go"]);
  });
});

describe("extractTextFromPdfBuffer", () => {
  it("extracts text from compressed FlateDecode PDF streams", () => {
    const contentStream = "BT /F1 12 Tf 72 720 Td (Experienced in TypeScript and Prisma) Tj ET";
    const compressed = deflateSync(Buffer.from(contentStream, "latin1"));
    const fakePdf = Buffer.concat([
      Buffer.from("%PDF-1.4\n1 0 obj\n<< /Filter /FlateDecode >>\nstream\n", "latin1"),
      compressed,
      Buffer.from("\nendstream\nendobj\n%%EOF", "latin1"),
    ]);

    const extracted = extractTextFromPdfBuffer(fakePdf);
    expect(extracted).toContain("Experienced in TypeScript and Prisma");
  });
});
