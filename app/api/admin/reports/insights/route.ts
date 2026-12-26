import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

interface InsightsResponse {
  mode: "ai" | "rule-based";
  executiveSummary: string;
  keyTrends: string[];
  recommendations: string[];
}

export async function POST() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [totalStudents, verifiedRecruiters, openJobs, stageGroups, studentsByDept, selectedApps, jobs] =
    await Promise.all([
      prisma.studentProfile.count(),
      prisma.recruiterProfile.count({ where: { isVerified: true } }),
      prisma.job.count({ where: { status: "OPEN" } }),
      prisma.application.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.studentProfile.groupBy({ by: ["department"], _count: { _all: true } }),
      prisma.application.findMany({
        where: { status: "SELECTED" },
        select: { student: { select: { id: true, department: true } } },
      }),
      prisma.job.findMany({
        where: { status: "OPEN" },
        select: { requiredSkills: true },
      }),
    ]);

  const stageCounts = Object.fromEntries(stageGroups.map((g) => [g.status, g._count._all]));
  const totalApplications = Object.values(stageCounts).reduce((a, b) => a + b, 0);
  const placedStudents = new Set(selectedApps.map((a) => a.student.id)).size;

  const skillFreq = new Map<string, number>();
  for (const job of jobs) {
    for (const skill of job.requiredSkills) {
      skillFreq.set(skill, (skillFreq.get(skill) ?? 0) + 1);
    }
  }
  const topSkills = Array.from(skillFreq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([skill, count]) => `${skill} (${count})`);

  const deptSummary = studentsByDept.map((d) => {
    const selected = selectedApps.filter((a) => a.student.department === d.department).length;
    return `${d.department}: ${selected}/${d._count._all} placed`;
  });

  const buildFallback = (): InsightsResponse => ({
    mode: "rule-based",
    executiveSummary: `${placedStudents} of ${totalStudents} registered students have received offers across ${totalApplications} total applications and ${openJobs} open drives.`,
    keyTrends: [
      `Application funnel: ${stageCounts.APPLIED ?? 0} Applied, ${stageCounts.SHORTLISTED ?? 0} Shortlisted, ${stageCounts.INTERVIEW ?? 0} Interview, ${stageCounts.SELECTED ?? 0} Selected.`,
      topSkills.length > 0
        ? `Most requested skills in open drives: ${topSkills.join(", ")}.`
        : "No skill tags specified on current open drives.",
    ],
    recommendations: [
      verifiedRecruiters < 3
        ? "Onboard and verify additional recruiters to broaden campus opportunities."
        : "Continue monitoring pending job approvals and recruiter engagement.",
      "Share top requested skills with departments to guide student interview preparation.",
    ],
  });

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(buildFallback());
  }

  const prompt = [
    "You are a campus placement analytics advisor. Summarize these placement metrics for a Placement Officer.",
    'Return ONLY valid JSON with keys: { "executiveSummary": string, "keyTrends": string[], "recommendations": string[] }.',
    "Keep executiveSummary to 2 sentences, and each array to 2-3 concise, actionable bullets.",
    "",
    `Registered Students: ${totalStudents}`,
    `Verified Recruiters: ${verifiedRecruiters}`,
    `Open Jobs: ${openJobs}`,
    `Placed Students: ${placedStudents}`,
    `Total Applications: ${totalApplications}`,
    `Stage Breakdown: ${JSON.stringify(stageCounts)}`,
    `Department Breakdown: ${deptSummary.join("; ") || "None"}`,
    `Top Requested Skills: ${topSkills.join(", ") || "None"}`,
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
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };

    const rawText = geminiJson.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    const parsed = JSON.parse(rawText) as Partial<InsightsResponse>;

    return NextResponse.json({
      mode: "ai",
      executiveSummary: parsed.executiveSummary ?? buildFallback().executiveSummary,
      keyTrends: Array.isArray(parsed.keyTrends) ? parsed.keyTrends : [],
      recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
    } satisfies InsightsResponse);
  } catch (error) {
    console.error("Gemini insights fallback:", error);
    return NextResponse.json(buildFallback());
  }
}
