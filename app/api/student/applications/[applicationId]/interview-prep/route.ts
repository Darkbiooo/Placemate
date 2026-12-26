import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { readResumeText } from "@/lib/resume-matcher";

interface InterviewPrepResponse {
  mode: "ai" | "rule-based";
  technicalQuestions: string[];
  behavioralQuestions: string[];
  prepTips: string[];
}

export async function POST(
  _request: Request,
  context: { params: Promise<{ applicationId: string }> },
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.role !== "STUDENT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { applicationId } = await context.params;

  const application = await prisma.application.findFirst({
    where: {
      id: applicationId,
      student: { userId: session.user.id },
    },
    include: {
      job: {
        select: {
          title: true,
          description: true,
          requiredSkills: true,
          recruiter: { select: { companyName: true } },
        },
      },
      student: {
        select: { skills: true, department: true, course: true },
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
  const skills = application.job.requiredSkills;

  const buildFallback = (): InterviewPrepResponse => ({
    mode: "rule-based",
    technicalQuestions: [
      `Walk through a project from your resume and explain the architecture and trade-offs you made.`,
      skills.length > 0
        ? `How have you used ${skills.slice(0, 3).join(", ")} in practice, and what challenges did you solve?`
        : `Explain a complex bug you debugged recently and how you verified the fix.`,
      `How would you design and optimize a database-backed feature for ${application.job.title}?`,
    ],
    behavioralQuestions: [
      `Why are you interested in the ${application.job.title} role at ${application.job.recruiter.companyName}?`,
      "Tell me about a time you worked on a tight deadline or resolved a disagreement in a team.",
    ],
    prepTips: [
      "Prepare 2–3 STAR-format stories from your projects or internships.",
      skills.length > 0
        ? `Review core fundamentals for: ${skills.join(", ")}.`
        : "Review data structures, SQL queries, and system basics.",
    ],
  });

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(buildFallback());
  }

  const prompt = [
    "You are a technical interview coach. Generate tailored interview prep for this campus candidate.",
    'Return ONLY valid JSON with keys: { "technicalQuestions": string[], "behavioralQuestions": string[], "prepTips": string[] }.',
    "Provide 3-4 technicalQuestions, 2-3 behavioralQuestions, and 2-3 prepTips.",
    "",
    `Company: ${application.job.recruiter.companyName}`,
    `Role: ${application.job.title}`,
    `Required Skills: ${skills.join(", ") || "Not specified"}`,
    `Job Description: ${application.job.description.slice(0, 1500)}`,
    `Student Skills: ${application.student.skills.join(", ") || "None"}`,
    `Resume Extract:\n${resumeText ? resumeText.slice(0, 4000) : "(No readable text extracted)"}`,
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
            temperature: 0.5,
          },
        }),
      },
    );

    if (!geminiRes.ok) {
      throw new Error(`Gemini API status ${geminiRes.status}`);
    }

    const geminiJson = (await geminiRes.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };

    const rawText = geminiJson.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    const parsed = JSON.parse(rawText) as Partial<InterviewPrepResponse>;

    return NextResponse.json({
      mode: "ai",
      technicalQuestions: Array.isArray(parsed.technicalQuestions) ? parsed.technicalQuestions : [],
      behavioralQuestions: Array.isArray(parsed.behavioralQuestions) ? parsed.behavioralQuestions : [],
      prepTips: Array.isArray(parsed.prepTips) ? parsed.prepTips : [],
    } satisfies InterviewPrepResponse);
  } catch (error) {
    console.error("Gemini interview prep fallback:", error);
    return NextResponse.json(buildFallback());
  }
}
