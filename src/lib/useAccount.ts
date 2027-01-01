import { useEffect, useState } from "react";

export type Account = {
  email: string;
  email_verified: boolean;
  /** Uploads images to the PixelVault account the user connected, if any. */
  pixelvault_key: string | null;
};

/** The signed-in account, null without one, or undefined while loading. */
export function useAccount(): Account | null | undefined {
  const [account, setAccount] = useState<Account | null>();
  const confirmed = !!account?.email_verified;

  useEffect(() => {
    async function load() {
      const data = await fetch("/api/auth/me")
        .then((res) => res.json())
        .catch(() => null);
      setAccount((prev) => (data ? data.user : (prev ?? null)));
    }
    if (confirmed) return;
    load();
    // People sign in or confirm their email in another tab, then come back.
    window.addEventListener("focus", load);
    return () => window.removeEventListener("focus", load);
  }, [confirmed]);

  return account;
}
