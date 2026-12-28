const PLUNK_API_URL = "https://next-api.useplunk.com/v1/send";
const SEND_TIMEOUT_MS = 5000;

export type Email = { to: string; from: string; subject: string; html: string; text: string };

/**
 * Node transport: Plunk. Returns false when no provider is configured, so the
 * caller can log the email instead. The Workers build swaps in
 * email-transport.workers.ts.
 */
export async function deliver({ to, from, subject, html }: Email): Promise<boolean> {
  if (!process.env.PLUNK_API_KEY) return false;

  // Bound the send so a hung provider can't stall the request path that awaits
  // it (comment POST awaits the notification before the response is flushed).
  const res = await fetch(PLUNK_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.PLUNK_API_KEY}`,
    },
    body: JSON.stringify({ to, from, subject, body: html }),
    signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
  });

  if (!res.ok) {
    const error = await res.text();
    throw new Error(`Plunk email failed (${res.status}): ${error}`);
  }
  return true;
}
