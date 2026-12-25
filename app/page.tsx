import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, getDashboardPathForRole } from "@/lib/auth-helpers";

export const instant = false;

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user) {
    redirect(getDashboardPathForRole(user.role));
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50/70 via-slate-50 to-slate-100 text-slate-900 flex flex-col">
      <header className="bg-transparent">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2 font-semibold text-lg">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-900 text-sm font-bold text-white">
              P
            </span>
            <span>PlaceMate</span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 transition-colors"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-1 flex-col justify-center px-4 py-16 sm:px-6">
        <div className="max-w-2xl">
          <span className="inline-flex rounded-full bg-slate-900/5 border border-slate-200 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-700">
            Smart Campus Placement Management System
          </span>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Centralized campus recruitment for students, recruiters, and placement cells.
          </h1>
          <p className="mt-4 text-lg text-slate-600">
            Manage academic profiles, resumes, job postings, automated eligibility checks, and
            real-time application stages in one unified platform.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              href="/register"
              className="rounded-lg bg-blue-900 px-6 py-3 text-sm font-medium text-white hover:bg-blue-800 transition-colors"
            >
              Create Account
            </Link>
            <Link
              href="/login"
              className="rounded-lg border border-slate-300 bg-white px-6 py-3 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
            >
              Sign in to Dashboard
            </Link>
          </div>
        </div>

        <div className="mt-16 grid grid-cols-1 gap-6 sm:grid-cols-3">
          {[
            {
              title: "For Students",
              desc: "Build your academic profile, upload resumes, check job eligibility, and track every interview stage.",
            },
            {
              title: "For Recruiters",
              desc: "Publish campus openings with clear eligibility criteria, inspect applicants, and update shortlists.",
            },
            {
              title: "For Placement Officers",
              desc: "Verify recruiters, moderate job drives, manage student accounts, and monitor placement analytics.",
            },
          ].map((card) => (
            <div
              key={card.title}
              className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-6 shadow-sm"
            >
              <h2 className="text-base font-semibold text-slate-900">{card.title}</h2>
              <p className="mt-2 text-sm text-slate-600">{card.desc}</p>
            </div>
          ))}
        </div>
        <div className="mt-16 rounded-2xl border border-slate-200/80 bg-slate-50/90 p-8 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">How PlaceMate Works</h2>
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-3">
            {[
              {
                step: "01",
                title: "Build Profile & Upload Resume",
                desc: "Students enter academic details (CGPA, backlogs, skills) and upload tailored PDF resumes.",
              },
              {
                step: "02",
                title: "Automated Eligibility & Skill Match",
                desc: "Open drives automatically verify academic eligibility and highlight matching resume skills.",
              },
              {
                step: "03",
                title: "Track Every Selection Stage",
                desc: "Recruiters shortlist candidates while students and placement officers track live progress.",
              },
            ].map((item) => (
              <div key={item.step} className="space-y-2">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-blue-900 text-xs font-bold text-white">
                  {item.step}
                </span>
                <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        PlaceMate · Smart Campus Placement Management System
      </footer>
    </div>
  );
}
