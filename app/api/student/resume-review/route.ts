import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { computeSkillMatch, readResumeText } from "@/lib/resume-matcher";

interface ResumeReviewResponse {
  mode: "ai" | "rule-based";
  summary: string;
  strengths: string[];
  gaps: string[];
  improvements: string[];
}

function buildRuleBasedReview(params: {
  resumeText: string;
  studentSkills: string[];
  jobTitle?: string;
  requiredSkills: string[];
}): ResumeReviewResponse {
  const { resumeText, studentSkills, jobTitle, requiredSkills } = params;
  const wordCount = resumeText ? resumeText.split(/\s+/).filter(Boolean).length : 0;
  const match = computeSkillMatch({
    requiredSkills,
    studentSkills,
    resumeText,
  });

  const strengths: string[] = [];
  const gaps: string[] = [];
  const improvements: string[] = [];

  if (resumeText.length > 0) {
    strengths.push(`Readable PDF text detected (~${wordCount} words).`);
  } else {
    gaps.push("Could not extract text from the PDF (it may be scanned or image-based).");
    improvements.push("Export your resume as a text-based PDF from Word, Google Docs, or LaTeX.");
  }

  if (studentSkills.length > 0) {
    strengths.push(`Profile lists ${studentSkills.length} skills (${studentSkills.slice(0, 5).join(", ")}).`);
  } else {
    gaps.push("No skills listed on your student profile yet.");
    improvements.push("Add your core technical skills in your profile for better matching.");
  }

  if (requiredSkills.length > 0) {
    if (match.matchedSkills.length > 0) {
      strengths.push(`Matches ${match.matchedSkills.length}/${requiredSkills.length} required skills: ${match.matchedSkills.join(", ")}.`);
    }
    if (match.missingSkills.length > 0) {
      gaps.push(`Missing required skills for ${jobTitle ?? "this role"}: ${match.missingSkills.join(", ")}.`);
      improvements.push(`Highlight projects or coursework demonstrating ${match.missingSkills.slice(0, 3).join(", ")} if you have experience with them.`);
    }
  } else {
    improvements.push("Quantify project outcomes with metrics (e.g., latency reduced, users served, test coverage).");
  }

  if (wordCount > 0 && wordCount < 150) {
    improvements.push("Your resume text looks brief—consider expanding project descriptions and technical impact.");
  }

  return {
    mode: "rule-based",
    summary: jobTitle
      ? `Rule-based review for ${jobTitle} (Skill match: ${match.score}%). Add GEMINI_API_KEY in .env for full AI feedback.`
      : "Rule-based resume check complete. Add GEMINI_API_KEY in .env for full AI feedback.",
    strengths,
    gaps,
    improvements,
  };
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.role !== "STUDENT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    resumeId?: string;
    jobId?: string;
  };

  const student = await prisma.studentProfile.findUnique({
    where: { userId: session.user.id },
    include: {
      resumes: {
        orderBy: [{ isPrimary: "desc" }, { createdAt: "desc" }],
      },
    },
  });

  if (!student) {
    return NextResponse.json(
      { error: "Please save your student profile first." },
      { status: 400 },
    );
  }

  const targetResume = body.resumeId
    ? student.resumes.find((r) => r.id === body.resumeId)
    : student.resumes[0];

  if (!targetResume) {
    return NextResponse.json(
      { error: "Please upload a PDF resume first to run a review." },
      { status: 400 },
    );
  }

  const job = body.jobId
    ? await prisma.job.findUnique({
        where: { id: body.jobId },
        select: {
          title: true,
          description: true,
          requiredSkills: true,
          recruiter: { select: { companyName: true } },
        },
      })
    : null;

  const resumeText = await readResumeText(targetResume.storageKey);
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    return NextResponse.json(
      buildRuleBasedReview({
        resumeText,
        studentSkills: student.skills,
        jobTitle: job ? `${job.title} at ${job.recruiter.companyName}` : undefined,
        requiredSkills: job?.requiredSkills ?? [],
      }),
    );
  }

  const prompt = [
    "You are a campus placement career coach. Review this student's resume and return ONLY valid JSON with keys:",
    '{ "summary": string, "strengths": string[], "gaps": string[], "improvements": string[] }',
    "Keep each array to 2-4 concise, actionable bullet points.",
    "",
    `Student Department: ${student.department}, Course: ${student.course}, CGPA: ${student.cgpa.toString()}`,
    `Profile Skills: ${student.skills.join(", ") || "None"}`,
    job
      ? `Target Job: ${job.title} at ${job.recruiter.companyName}\nRequired Skills: ${job.requiredSkills.join(", ") || "Not specified"}\nJob Description: ${job.description.slice(0, 1500)}`
      : "Target Job: General campus software/engineering placement readiness",
    "",
    `Extracted Resume Text:\n${resumeText ? resumeText.slice(0, 6000) : "(No readable text extracted from PDF)"}`,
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
            temperature: 0.4,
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
    const parsed = JSON.parse(rawText) as Partial<ResumeReviewResponse>;

    return NextResponse.json({
      mode: "ai",
      summary: parsed.summary ?? "AI resume review complete.",
      strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
      gaps: Array.isArray(parsed.gaps) ? parsed.gaps : [],
      improvements: Array.isArray(parsed.improvements) ? parsed.improvements : [],
    } satisfies ResumeReviewResponse);
  } catch (error) {
    console.error("Gemini resume review fallback:", error);
    return NextResponse.json(
      buildRuleBasedReview({
        resumeText,
        studentSkills: student.skills,
        jobTitle: job ? `${job.title} at ${job.recruiter.companyName}` : undefined,
        requiredSkills: job?.requiredSkills ?? [],
      }),
    );
  }
}
