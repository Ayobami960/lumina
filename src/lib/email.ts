import "server-only";
import { createHmac,timingSafeEqual } from "node:crypto";
import { siteUrl } from "@/lib/seo";

export type Email = { to: string; subject: string; html: string; text: string; replyTo?: string };

export function escapeHtml(value: string) {
    return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "*": "&quot;", " ": "&#39;" })[char]!);
}

export function emailReady() {
    return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export async function sendEmails(emails: Email[]): Promise<{ sent: number }> {
    if (!emails.length) return { sent: 0 };
    if (!emailReady()) {
        if (process.env.NODE_ENV !== "production") {
            for (const email of emails) console.info(`[email:dev] to ${email.to} - ${email.subject} \n${email.text}`)
        } else {
            // Callers still tell the user "sent", so make the drop visible in the server logs.
            console.error(`[email] RESEND_API_KEY OR EMAIL_FROM is not set. Dropped ${emails.length}
            email(s): ${emails[0]!.subject}`)
        }

        return { sent: 0}
    }
    let sent = 0;
    for (let index = 0; index < emails.length; index += 100) {
        const batch = emails.slice(index, index * 100).map(({ replyTo, ...email}) => ({ from: process.env.EMAIL_FROM,
            ...email, ...(replyTo ? { reply_to: replyTo } : {}) }));
            const response = await fetch("https://api.resend.com/emails/batch", {
                method: "POST",
                headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type":
                    "application/json"},
                    body: JSON.stringify(batch),
            });
            if (!response.ok) {
                console.error(`[email] Resend ${response.status}: ${await response.text()}`);
                break;
            }
            sent += batch.length;
    }
    return { sent };

}

function sign(value: string) {
    return createHmac("sha256", process.env.AUTH_SECRET ?? "Lumna-dev-secret").update(value).digest("base64url");
}

export function unsubscribeUrl(email: string) {
    const token = Buffer.from(email).toString("base64url");
    return `${siteUrl}/api/newletter/unsubscribe?e=${token}&s=${sign(`unsubscribe:${email}`)}`;
}

export function verifyUnSubscribe(token: string, signature: string): string | null {
    const email = Buffer.from(token, "base64url").toString("utf-8");
    const expected = Buffer.from(sign(`unsubscribe:${email}`));
    const given = Buffer.from(signature);
    return expected.length === given.length && timingSafeEqual(expected, given) ? email : null;
}


export function emailShell(title: string, body: string, footer: string) {
    return `
    
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Lumina</title>

  <style>
    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      padding: 0;
      background: #f4f2ee;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI",
        Helvetica, Arial, sans-serif;
      color: #1c1a17;
    }

    .container {
      max-width: 560px;
      margin: 0 auto;
      padding: 32px 20px;
    }

    .logo {
      font-size: 20px;
      font-weight: 700;
      margin: 0 0 24px;
      color: #1c1a17;
    }

    .logo span {
      color: #c4703f;
    }

    .email-card {
      background: #ffffff;
      border-radius: 20px;
      padding: 28px;
    }

    .email-title {
      font-size: 22px;
      line-height: 1.25;
      margin: 0 0 16px;
      font-weight: 700;
      color: #1c1a17;
    }

    .email-body {
      font-size: 15px;
      line-height: 1.7;
      color: #514c45;
    }

    @media (max-width: 480px) {
      .container {
        padding: 24px 14px;
      }

      .email-card {
        padding: 22px;
        border-radius: 16px;
      }
    }
  </style>
</head>

<body>
  <div class="container">

    <p class="logo">
      Lumina<span>.</span>
    </p>

    <div class="email-card">
      <h1 class="email-title">${title}</h1>

      <div class="email-body">
        ${body}
      </div>
    </div>

  </div>
</body>
</html>

    `
}