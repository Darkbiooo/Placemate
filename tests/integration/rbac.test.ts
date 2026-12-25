import { beforeEach, describe, expect, it, vi } from "vitest";

const mockAuth = vi.fn();

const mockPrisma = {
  user: {
    findUnique: vi.fn(),
    update: vi.fn(),
  },
  recruiterProfile: {
    findUnique: vi.fn(),
    update: vi.fn(),
  },
  resume: {
    findUnique: vi.fn(),
  },
  application: {
    findFirst: vi.fn(),
  },
};

vi.mock("@/auth", () => ({
  auth: () => mockAuth(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

vi.mock("@/lib/notifications", () => ({
  createNotification: vi.fn(),
}));

describe("API authorization & RBAC integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks unauthenticated access to student profile API", async () => {
    mockAuth.mockResolvedValue(null);
    const { GET } = await import("@/app/api/student/profile/route");
    const res = await GET();
    expect(res.status).toBe(401);
  });

  it("blocks recruiter role from accessing student profile API", async () => {
    mockAuth.mockResolvedValue({ user: { id: "u1", role: "RECRUITER" } });
    const { GET } = await import("@/app/api/student/profile/route");
    const res = await GET();
    expect(res.status).toBe(403);
  });

  it("blocks student role from creating recruiter jobs", async () => {
    mockAuth.mockResolvedValue({ user: { id: "u2", role: "STUDENT" } });
    const { POST } = await import("@/app/api/recruiter/jobs/route");
    const req = new Request("http://localhost:3000/api/recruiter/jobs", {
      method: "POST",
      body: JSON.stringify({}),
    });
    const res = await POST(req);
    expect(res.status).toBe(403);
  });

  it("prevents admin from deactivating their own account", async () => {
    mockAuth.mockResolvedValue({ user: { id: "admin_1", role: "ADMIN" } });
    const { PATCH } = await import("@/app/api/admin/users/[userId]/route");
    const req = new Request("http://localhost:3000/api/admin/users/admin_1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "INACTIVE" }),
    });
    const res = await PATCH(req, { params: Promise.resolve({ userId: "admin_1" }) });
    expect(res.status).toBe(400);
  });

  it("blocks a recruiter from downloading a resume not submitted to their jobs", async () => {
    mockAuth.mockResolvedValue({ user: { id: "rec_1", role: "RECRUITER" } });
    mockPrisma.resume.findUnique.mockResolvedValue({
      id: "res_1",
      storageKey: "stu_1/cv.pdf",
      fileName: "cv.pdf",
      mimeType: "application/pdf",
      student: { userId: "stu_user_1" },
    });
    mockPrisma.application.findFirst.mockResolvedValue(null);

    const { GET } = await import("@/app/api/resumes/[resumeId]/route");
    const req = new Request("http://localhost:3000/api/resumes/res_1");
    const res = await GET(req, { params: Promise.resolve({ resumeId: "res_1" }) });
    expect(res.status).toBe(403);
  });
});
