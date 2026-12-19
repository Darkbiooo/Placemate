import { prisma } from "@/lib/prisma";

interface CreateNotificationInput {
  userId: string;
  title: string;
  message: string;
  link?: string;
  emailTo?: string;
}

/**
 * Creates an in-app notification and optionally sends an email via Resend
 * when RESEND_API_KEY and EMAIL_FROM are configured.
 */
export async function createNotification({
  userId,
  title,
  message,
  link,
  emailTo,
}: CreateNotificationInput) {
  const notification = await prisma.notification.create({
    data: {
      userId,
      title,
      message,
      link: link ?? null,
    },
  });

  const resendKey = process.env.RESEND_API_KEY;
  const emailFrom = process.env.EMAIL_FROM;

  if (resendKey && emailFrom && emailTo) {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: emailFrom,
        to: emailTo,
        subject: `PlaceMate: ${title}`,
        text: link ? `${message}\n\nView details: ${link}` : message,
      }),
    }).catch((err) => {
      console.error("Optional email notification failed:", err);
    });
  }

  return notification;
}
