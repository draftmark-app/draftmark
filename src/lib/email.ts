import { deliver } from "./email-transport";
import { count } from "./format";

function sender(name: "login" | "notifications"): string {
  return `${name}@${process.env.EMAIL_DOMAIN || "draftmark.app"}`;
}

async function sendEmail(
  to: string,
  from: string,
  subject: string,
  html: string,
  // The actionable value (e.g. the magic-login URL): the plain-text version of
  // the email, and what local dev logs instead of sending.
  plain: { label: string; detail: string }
): Promise<void> {
  const text = `${subject}\n\n${plain.detail}\n`;
  const sent = await deliver({ to, from, subject, html, text });
  if (!sent) console.log(`\n[${plain.label}] ${to}\n${plain.detail}\n`);
}

export async function sendMagicLinkEmail(
  email: string,
  loginUrl: string
): Promise<void> {
  await sendEmail(
    email,
    sender("login"),
    "Your login link for Draftmark",
    `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 40px 20px;">
          <h2 style="margin-bottom: 24px;">Sign in to Draftmark</h2>
          <p style="color: #333; margin-bottom: 24px;">
            Click the button below to sign in. This link expires in 15 minutes.
          </p>
          <a href="${loginUrl}"
             style="display: inline-block; background: #111; color: #fff; padding: 12px 22px; border-radius: 3px; text-decoration: none; font-weight: 700;">
            Sign in to Draftmark
          </a>
          <p style="color: #6b6b6b; font-size: 13px; margin-top: 32px;">
            If you didn't request this link, you can safely ignore this email.
          </p>
        </div>
      `,
    { label: "Magic Link", detail: loginUrl }
  );
}

export async function sendCommentNotificationEmail(
  email: string,
  opts: { docTitle: string | null; docUrl: string }
): Promise<void> {
  const title = opts.docTitle?.trim() || "your document";
  await sendEmail(
    email,
    sender("notifications"),
    `New feedback on "${title}"`,
    `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 40px 20px;">
          <h2 style="margin-bottom: 24px;">New feedback on Draftmark</h2>
          <p style="color: #333; margin-bottom: 24px;">
            Someone left new feedback on <strong>${escapeHtml(title)}</strong>.
          </p>
          <a href="${escapeHtml(opts.docUrl)}"
             style="display: inline-block; background: #111; color: #fff; padding: 12px 22px; border-radius: 3px; text-decoration: none; font-weight: 700;">
            View the document
          </a>
          <p style="color: #6b6b6b; font-size: 13px; margin-top: 32px;">
            You're receiving this because you own this document on Draftmark.
          </p>
        </div>
      `,
    { label: "Comment Notification", detail: opts.docUrl }
  );
}

export async function sendReplyConfirmationEmail(
  email: string,
  opts: { docTitle: string | null; confirmUrl: string }
): Promise<void> {
  const title = opts.docTitle?.trim() || "a document";
  await sendEmail(
    email,
    sender("notifications"),
    "Confirm reply notifications on Draftmark",
    `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 40px 20px;">
          <h2 style="margin-bottom: 24px;">Confirm reply notifications</h2>
          <p style="color: #333; margin-bottom: 24px;">
            You asked to be emailed when someone replies to your comment on
            <strong>${escapeHtml(title)}</strong>. Confirm to start receiving them.
          </p>
          <a href="${escapeHtml(opts.confirmUrl)}"
             style="display: inline-block; background: #111; color: #fff; padding: 12px 22px; border-radius: 3px; text-decoration: none; font-weight: 700;">
            Confirm notifications
          </a>
          <p style="color: #6b6b6b; font-size: 13px; margin-top: 32px;">
            If you didn't request this, you can safely ignore this email — no notifications will be sent.
          </p>
        </div>
      `,
    { label: "Reply Confirmation", detail: opts.confirmUrl }
  );
}

export async function sendReplyNotificationEmail(
  email: string,
  opts: { docTitle: string | null; docUrl: string; unsubUrl: string }
): Promise<void> {
  const title = opts.docTitle?.trim() || "a document";
  await sendEmail(
    email,
    sender("notifications"),
    `New reply on "${title}"`,
    `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 40px 20px;">
          <h2 style="margin-bottom: 24px;">New reply on Draftmark</h2>
          <p style="color: #333; margin-bottom: 24px;">
            Someone replied to your comment on <strong>${escapeHtml(title)}</strong>.
          </p>
          <a href="${escapeHtml(opts.docUrl)}"
             style="display: inline-block; background: #111; color: #fff; padding: 12px 22px; border-radius: 3px; text-decoration: none; font-weight: 700;">
            View the reply
          </a>
          <p style="color: #6b6b6b; font-size: 13px; margin-top: 32px;">
            <a href="${escapeHtml(opts.unsubUrl)}" style="color: #6b6b6b;">Unsubscribe from replies to this comment</a>
          </p>
        </div>
      `,
    { label: "Reply Notification", detail: `${opts.docUrl}\n\nUnsubscribe: ${opts.unsubUrl}` }
  );
}

export async function sendNewDocsEmail(
  email: string,
  { docs, total }: {
    docs: { title: string; url: string; author: string; listedFrom: Date }[];
    /** More than `docs` holds when there are too many to list. */
    total: number;
  }
): Promise<void> {
  const items = docs.map(({ title, url, author, listedFrom }) => ({
    title: title.length > 120 ? `${title.slice(0, 120)}…` : title,
    url,
    details: `${author}, ${
      listedFrom <= new Date()
        ? "on Explore now"
        : `on Explore from ${listedFrom.toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" })}`
    }`,
  }));
  const more = total > docs.length ? `And ${total - docs.length} more.` : "";
  await sendEmail(
    email,
    sender("notifications"),
    `${count(total, "doc")} from new accounts on Draftmark`,
    `
        <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto; padding: 40px 20px;">
          <h2 style="margin-bottom: 12px;">${count(total, "doc")} from new accounts</h2>
          <p style="color: #333; margin-bottom: 24px;">
            Look for spam. Docs reach Explore and search engines a week after
            their account confirms its email.
          </p>
          ${items
            .map(
              ({ title, url, details }) => `<p style="margin: 0 0 18px; line-height: 1.5;">
            <a href="${escapeHtml(url)}" style="color: #111; font-weight: 700;">${escapeHtml(title)}</a><br>
            <span style="color: #6b6b6b; font-size: 14px;">${escapeHtml(details)}</span>
          </p>`
            )
            .join("\n          ")}
          ${more && `<p style="color: #333;">${more}</p>`}
        </div>
      `,
    {
      label: "New Docs",
      detail: [...items.map(({ title, url, details }) => `${title}\n${url}\n${details}`), more]
        .filter(Boolean)
        .join("\n\n"),
    }
  );
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
