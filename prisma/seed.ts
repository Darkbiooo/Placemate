import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { AccountStatus, PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import { Pool } from "pg";

const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL or DIRECT_URL must be set to run seed");
}

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_PROD_SEED !== "true") {
    throw new Error(
      "Refusing to seed demo users in production. Set ALLOW_PROD_SEED=true and SEED_DEFAULT_PASSWORD to override.",
    );
  }

  const rawPassword = process.env.SEED_DEFAULT_PASSWORD ?? "Password123!";
  if (process.env.NODE_ENV === "production" && !process.env.SEED_DEFAULT_PASSWORD) {
    throw new Error("SEED_DEFAULT_PASSWORD must be set when seeding in production.");
  }

  const defaultPassword = await bcrypt.hash(rawPassword, 12);

  // 1. Placement Administrator
  const admin = await prisma.user.upsert({
    where: { email: "admin@placemate.edu" },
    update: {},
    create: {
      email: "admin@placemate.edu",
      name: "Placement Officer",
      passwordHash: defaultPassword,
      role: Role.ADMIN,
      status: AccountStatus.ACTIVE,
    },
  });

  // 2. Sample Recruiter
  const recruiterUser = await prisma.user.upsert({
    where: { email: "recruiter@acme.com" },
    update: {},
    create: {
      email: "recruiter@acme.com",
      name: "Acme Talent Team",
      passwordHash: defaultPassword,
      role: Role.RECRUITER,
      status: AccountStatus.ACTIVE,
      recruiterProfile: {
        create: {
          companyName: "Acme Technologies",
          designation: "University Relations Lead",
          website: "https://acme.example.com",
          industry: "Software & Cloud",
          isVerified: true,
        },
      },
    },
  });

  // 3. Sample Student
  const studentUser = await prisma.user.upsert({
    where: { email: "student@placemate.edu" },
    update: {},
    create: {
      email: "student@placemate.edu",
      name: "Aditya Singh",
      passwordHash: defaultPassword,
      role: Role.STUDENT,
      status: AccountStatus.ACTIVE,
      studentProfile: {
        create: {
          rollNo: "2400971530015",
          department: "Computer Science & Engineering",
          course: "B.Tech",
          graduationYear: 2027,
          cgpa: 8.5,
          backlogs: 0,
          skills: ["TypeScript", "Next.js", "PostgreSQL", "Prisma"],
        },
      },
    },
  });

  console.log("Seeded users:", {
    admin: admin.email,
    recruiter: recruiterUser.email,
    student: studentUser.email,
  });
}

main()
  .catch((error) => {
    console.error("Seed error:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
