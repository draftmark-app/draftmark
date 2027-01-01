"use client";

import { useState } from "react";
import { PIXELVAULT_API } from "@/lib/image-host";

type Props = {
  /** The user's email here. They can connect an account with another one. */
  email: string;
  onConnected: (key: string) => void;
  onCancel: () => void;
};

async function post(path: string, body: unknown) {
  const res = await fetch(`${PIXELVAULT_API}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error?.message || "PixelVault didn’t answer. Try again.");
  return data.data;
}

/**
 * Connects the user's PixelVault account, or creates one, with a code PixelVault
 * emails them. The browser talks to PixelVault itself and gets a key that can
 * only upload images from this site.
 */
export default function ConnectPixelVault({ email: initialEmail, onConnected, onCancel }: Props) {
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  // Codes work once, so keep the key if only saving it fails.
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function sendCode() {
    await post("/v1/auth/device/start", { email, attribution: { source: "draftmark" } });
    setStep("code");
  }

  async function connect() {
    let newKey = key;
    if (!newKey) {
      const data = await post("/v1/auth/device/complete", {
        email,
        code: code.trim(),
        label: "Draftmark",
        replace_existing: true,
        allowed_origins: [window.location.origin],
      });
      newKey = data.publishable_key;
      setKey(newKey);
    }
    const saved = await fetch("/api/auth/pixelvault", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: newKey }),
    });
    if (!saved.ok) throw new Error("Couldn’t save the connection. Try again.");
    onConnected(newKey);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await (step === "email" ? sendCode() : connect());
    } catch (err) {
      // fetch throws a TypeError when it can't reach the server.
      setError(err instanceof Error && !(err instanceof TypeError) ? err.message : "Couldn’t connect. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="connect-title">
      <div>
        <h2 id="connect-title">{step === "email" ? "Connect PixelVault" : "Check your email"}</h2>
        <form onSubmit={handleSubmit}>
          {step === "email" ? (
            <>
              <p>
                Your images are stored in your own PixelVault account. It&rsquo;s
                free to start, and made by the same studio as Draftmark. If you
                don&rsquo;t have an account, this creates one.
              </p>
              <label className="field">
                Email for PixelVault
                <input
                  type="email"
                  className="input"
                  autoComplete="email"
                  required
                  autoFocus
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
              <p>
                <small>
                  By continuing you agree to PixelVault&rsquo;s{" "}
                  <a href="https://pixelvault.dev/terms/" target="_blank" rel="noopener noreferrer">
                    terms
                  </a>{" "}
                  and{" "}
                  <a href="https://pixelvault.dev/privacy/" target="_blank" rel="noopener noreferrer">
                    privacy policy
                  </a>
                  . It may email you occasional tips and offers, which you can turn
                  off.
                </small>
              </p>
            </>
          ) : (
            <>
              <p>
                PixelVault sent a 6-digit code to <b>{email}</b>. It works for 10
                minutes.
              </p>
              <label className="field">
                Code
                <input
                  type="text"
                  className="input"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                  autoFocus
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
              </label>
              <p>
                <button
                  type="button"
                  className="text-btn"
                  onClick={() => {
                    setStep("email");
                    setCode("");
                    setError("");
                  }}
                >
                  Send a new code or change the email
                </button>
              </p>
            </>
          )}
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="modal-actions">
            <button type="submit" className="btn-primary" disabled={busy}>
              {step === "email"
                ? busy ? "Sending…" : "Email me a code"
                : busy ? "Connecting…" : "Connect and add image"}
            </button>
            <button type="button" className="btn-ghost" onClick={onCancel} disabled={busy}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
