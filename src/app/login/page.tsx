"use client";

import { useState } from "react";
import Nav from "@/components/Nav";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;

    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Something went wrong");
        return;
      }

      setSent(true);
    } catch {
      setError("Failed to send login link");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Nav />
      <main className="panel-page">
        {sent ? (
          <>
            <h1>Check your email</h1>
            <p>
              We sent a sign-in link to <b>{email}</b>. It works for 15 minutes.
              If it doesn&rsquo;t arrive, look in your spam folder.
            </p>
          </>
        ) : (
          <>
            <h1>Sign in</h1>
            <p>We&rsquo;ll email you a link. There is no password.</p>
            <form onSubmit={handleSubmit} className="stack">
              <label className="field">
                Email
                <input
                  type="email"
                  className="input"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  autoFocus
                  required
                />
              </label>
              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}
              <button type="submit" className="btn-primary" disabled={submitting}>
                {submitting ? "Sending…" : "Email me a link"}
              </button>
            </form>
            <p>New here? The same link creates your account.</p>
          </>
        )}
      </main>
    </>
  );
}
