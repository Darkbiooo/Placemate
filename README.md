# PlaceMate — Smart Campus Placement Management System

A full-stack campus placement management platform built with **Next.js (App Router)**, **TypeScript**, **PostgreSQL**, **Prisma ORM**, **Auth.js (NextAuth v5)**, and **Tailwind CSS**.

---

## Features

- **Role-Based Access Control (`STUDENT`, `RECRUITER`, `ADMIN`)**
  - Middleware and server-side route protection for all dashboards, APIs, and resume files.
- **Student Module (`/student/*`)**
  - Manage personal/academic profile (`CGPA`, `backlogs`, `department`, `graduationYear`, `skills`).
  - Upload and manage private PDF resumes (`storage/resumes/`, served via `/api/resumes/[resumeId]`).
  - Browse/search/paginate open jobs with real-time eligibility checks and PDF skill-match scores.
  - Apply with a chosen resume and track application stage history.
- **Recruiter Module (`/recruiter/*`)**
  - Manage company profile and verification status.
  - Publish, edit, close/reopen, and delete job postings with configurable eligibility criteria.
  - Review applicants, inspect submitted resumes, sort by skill match, and update recruitment stages (`APPLIED` → `SHORTLISTED` → `INTERVIEW` → `SELECTED` / `REJECTED`).
- **Admin / Placement Officer Module (`/admin/*`)**
  - Activate/deactivate user accounts and verify recruiter companies.
  - Moderate (approve, edit, close, reject, delete) job postings.
  - View placement analytics and export applications as CSV (`/api/admin/reports/export`).
- **Notifications**
  - In-app notification bell (`Notification` table) for application updates, job moderation, and recruiter verification, with optional Resend email delivery.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript
- **Styling:** Tailwind CSS v4 + Lucide Icons
- **Database & ORM:** PostgreSQL + Prisma ORM (`@prisma/adapter-pg`)
- **Auth & Validation:** Auth.js v5 (Credentials + JWT) + Zod + `bcryptjs`
- **Testing & DevOps:** Vitest, Playwright, Docker, GitHub Actions

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your PostgreSQL and `AUTH_SECRET` values:
   ```bash
   cp .env.example .env
   ```

3. **Run database migrations and seed sample accounts:**
   ```bash
   npm run db:generate
   npm run db:migrate
   npm run db:seed
   ```

   Seeded demo accounts (password: `Password123!`):
   - **Student:** `student@placemate.edu`
   - **Recruiter:** `recruiter@acme.com`
   - **Admin:** `admin@placemate.edu`

4. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## Scripts

- `npm run dev` — Start development server
- `npm run build` — Build production bundle
- `npm run start` — Start production server
- `npm run lint` — Run ESLint
- `npm test` — Run Vitest unit & integration tests
- `npm run db:studio` — Open Prisma Studio

---

## Deployment

### Vercel + Managed PostgreSQL (Neon)
1. Push the repository to GitHub.
2. Import the project in Vercel and set `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, and `NEXTAUTH_URL` (plus optional `RESEND_API_KEY` and `EMAIL_FROM`).
3. Run `npx prisma migrate deploy` against your production database.

### Docker
```bash
docker build -t placemate .
docker run -p 3000:3000 --env-file .env placemate
```
