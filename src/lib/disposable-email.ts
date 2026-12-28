const MAX_AGE_MS = 24 * 60 * 60 * 1000;
const TIMEOUT_MS = 3000;

// One domain per line, with a newline at both ends. Kept as text because a Set
// of this many domains takes far more memory.
let list: { domains: string; fetchedAt: number } | null = null;

async function loadDomains(url: string): Promise<string> {
  if (list && Date.now() - list.fetchedAt < MAX_AGE_MS) return list.domains;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    list = { domains: `\n${await res.text()}\n`, fetchedAt: Date.now() };
  } catch (err) {
    // Letting a spammer in is better than turning everyone away.
    console.error("Couldn't load the list of disposable email domains", err);
  }
  return list?.domains ?? "";
}

/**
 * Whether an address belongs to a throwaway email service, or a subdomain of
 * one. Always false unless DISPOSABLE_EMAIL_LIST_URL is set.
 */
export async function isDisposableEmail(email: string): Promise<boolean> {
  const url = process.env.DISPOSABLE_EMAIL_LIST_URL;
  if (!url) return false;

  const domains = await loadDomains(url);
  const labels = email.slice(email.lastIndexOf("@") + 1).split(".").filter(Boolean);
  return labels.some((_, i) => domains.includes(`\n${labels.slice(i).join(".")}\n`));
}

export const DISPOSABLE_EMAIL_ERROR =
  "Temporary email addresses can't be used to create an account. Use one you'll keep.";
