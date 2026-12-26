import { NextResponse } from "next/server";
import { auth } from "@/auth";

interface DraftJobResponse {
  mode: "ai" | "rule-based";
  description: string;
  requiredSkills: string[];
}

function buildRuleBasedDraft(params: {
  title: string;
  jobType: string;
  location: string;
  hints: string;
}): DraftJobResponse {
  const { title, jobType, location, hints } = params;
  const parsedHints = hints
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const requiredSkills =
    parsedHints.length > 0 ? parsedHints : ["Problem Solving", "Git", "SQL", "Communication"];

  const description = [
    `We are hiring a ${title} (${jobType}) based in ${location || "our campus/hybrid office"}.`,
    "",
    "Key Responsibilities:",
    "- Design, build, and test reliable software features in collaboration with engineering teams.",
    "- Write clean, maintainable code and participate in peer code reviews.",
    "- Debug production issues and document technical solutions.",
    "",
    "Preferred Qualifications:",
    `- Strong foundation in ${requiredSkills.join(", ")}.`,
    "- Currently pursuing or completing a relevant degree with solid academic fundamentals.",
  ].join("\n");

  return {
    mode: "rule-based",
    description,
    requiredSkills,
  };
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.role !== "RECRUITER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    title?: string;
    jobType?: string;
    location?: string;
    hints?: string;
  };

  const title = body.title?.trim() ?? "";
  if (title.length < 2) {
    return NextResponse.json(
      { error: "Please enter a job title first so AI can draft the description." },
      { status: 400 },
    );
  }

  const jobType = body.jobType?.trim() || "Full-Time";
  const location = body.location?.trim() || "Hybrid";
  const hints = body.hints?.trim() || "";

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(buildRuleBasedDraft({ title, jobType, location, hints }));
  }

  const prompt = [
    "You are a campus recruitment specialist. Draft a clear, professional campus job posting.",
    'Return ONLY valid JSON with keys: { "description": string, "requiredSkills": string[] }.',
    "Keep description concise (120-200 words) with Responsibilities and Qualifications sections.",
    "Provide 4-8 concise skill tags in requiredSkills.",
    "",
    `Role Title: ${title}`,
    `Job Type: ${jobType}`,
    `Location: ${location}`,
    hints ? `Keywords / Tech Stack Hints: ${hints}` : "",
  ]
    .filter(Boolean)
    .join("\n");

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
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawText = geminiJson.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    const parsed = JSON.parse(rawText) as Partial<DraftJobResponse>;

    return NextResponse.json({
      mode: "ai",
      description: parsed.description ?? buildRuleBasedDraft({ title, jobType, location, hints }).description,
      requiredSkills: Array.isArray(parsed.requiredSkills) ? parsed.requiredSkills : [],
    } satisfies DraftJobResponse);
  } catch (error) {
    console.error("Gemini job draft fallback:", error);
    return NextResponse.json(buildRuleBasedDraft({ title, jobType, location, hints }));
  }
}
