import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { computeSkillMatch, readResumeText } from "@/lib/resume-matcher";

interface FitSummaryResponse {
  mode: "ai" | "rule-based";
  summary: string;
  highlights: string[];
  concerns: string[];
}

function buildRuleBasedFitSummary(params: {
  studentName: string;
  cgpa: number;
  minCgpa: number;
  backlogs: number;
  maxBacklogs: number;
  matchedSkills: string[];
  missingSkills: string[];
  score: number;
  hasResumeText: boolean;
}): FitSummaryResponse {
  const {
    studentName,
    cgpa,
    minCgpa,
    backlogs,
    maxBacklogs,
    matchedSkills,
    missingSkills,
    score,
    hasResumeText,
  } = params;

  const highlights: string[] = [
    `Academic record: CGPA ${cgpa.toFixed(2)} (min ${minCgpa.toFixed(2)}), ${backlogs} backlogs (max ${maxBacklogs}).`,
  ];
  if (matchedSkills.length > 0) {
    highlights.push(`Matched required skills (${score}%): ${matchedSkills.join(", ")}.`);
  }

  const concerns: string[] = [];
  if (missingSkills.length > 0) {
    concerns.push(`Missing required skills in profile/resume: ${missingSkills.join(", ")}.`);
  }
  if (!hasResumeText) {
    concerns.push("No readable PDF resume text found for deeper keyword analysis.");
  }

  return {
    mode: "rule-based",
    summary: `${studentName} matches ${score}% of required skills with a ${cgpa.toFixed(2)} CGPA. Use this as decision support alongside resume review.`,
    highlights,
    concerns,
  };
}

export async function POST(
  _request: Request,
  context: { params: Promise<{ applicationId: string }> },
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.role !== "RECRUITER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { applicationId } = await context.params;

  const application = await prisma.application.findFirst({
    where: {
      id: applicationId,
      job: {
        recruiter: { userId: session.user.id },
      },
    },
    include: {
      job: {
        select: {
          title: true,
          description: true,
          minCgpa: true,
          maxBacklogs: true,
          requiredSkills: true,
        },
      },
      student: {
        include: {
          user: { select: { name: true } },
        },
      },
      resume: {
        select: { storageKey: true },
      },
    },
  });

  if (!application) {
    return NextResponse.json({ error: "Application not found" }, { status: 404 });
  }

  const resumeText = await readResumeText(application.resume?.storageKey);
  const match = computeSkillMatch({
    requiredSkills: application.job.requiredSkills,
    studentSkills: application.student.skills,
    resumeText,
  });

  const cgpa = Number(application.student.cgpa.toString());
  const minCgpa = Number(application.job.minCgpa.toString());
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    return NextResponse.json(
      buildRuleBasedFitSummary({
        studentName: application.student.user.name,
        cgpa,
        minCgpa,
        backlogs: application.student.backlogs,
        maxBacklogs: application.job.maxBacklogs,
        matchedSkills: match.matchedSkills,
        missingSkills: match.missingSkills,
        score: match.score,
        hasResumeText: match.hasResumeText,
      }),
    );
  }

  const prompt = [
    "You are a technical recruiting assistant providing concise decision support (final shortlisting remains with the recruiter).",
    "Return ONLY valid JSON with keys: { \"summary\": string, \"highlights\": string[], \"concerns\": string[] }.",
    "Keep summary to 2 sentences max, and each array to 1-3 short bullets.",
    "",
    `Job Title: ${application.job.title}`,
    `Required Skills: ${application.job.requiredSkills.join(", ") || "Not specified"}`,
    `Job Description: ${application.job.description.slice(0, 1500)}`,
    "",
    `Candidate: ${application.student.user.name} (${application.student.course}, ${application.student.department}, Batch ${application.student.graduationYear})`,
    `CGPA: ${cgpa.toFixed(2)}, Backlogs: ${application.student.backlogs}`,
    `Profile Skills: ${application.student.skills.join(", ") || "None"}`,
    `Keyword Skill Match Score: ${match.score}% (Matched: ${match.matchedSkills.join(", ") || "None"}; Missing: ${match.missingSkills.join(", ") || "None"})`,
    `Candidate Note: ${application.notes || "None"}`,
    `Extracted Resume Text:\n${resumeText ? resumeText.slice(0, 5000) : "(No readable text extracted from PDF)"}`,
  ].join("\n");

  try {
    const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.3,
          },
        }),
      },
    );

    if (!geminiRes.ok) {
      throw new Error(`Gemini API status ${geminiRes.status}`);
    }

    const geminiJson = (await geminiRes.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawText = geminiJson.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    const parsed = JSON.parse(rawText) as Partial<FitSummaryResponse>;

    return NextResponse.json({
      mode: "ai",
      summary: parsed.summary ?? "AI fit summary generated.",
      highlights: Array.isArray(parsed.highlights) ? parsed.highlights : [],
      concerns: Array.isArray(parsed.concerns) ? parsed.concerns : [],
    } satisfies FitSummaryResponse);
  } catch (error) {
    console.error("Gemini fit summary fallback:", error);
    return NextResponse.json(
      buildRuleBasedFitSummary({
        studentName: application.student.user.name,
        cgpa,
        minCgpa,
        backlogs: application.student.backlogs,
        maxBacklogs: application.job.maxBacklogs,
        matchedSkills: match.matchedSkills,
        missingSkills: match.missingSkills,
        score: match.score,
        hasResumeText: match.hasResumeText,
      }),
    );
  }
}
