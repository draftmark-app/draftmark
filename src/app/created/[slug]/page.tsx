"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Nav from "@/components/Nav";

type DocCredentials = {
  magic_token: string;
  api_key: string;
  url: string;
  share_token?: string;
  share_url?: string;
};

function subscribeToStorage(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

function readStoredCreds(key: string): string | null {
  // Try localStorage first (persistent), fall back to sessionStorage (legacy)
  return localStorage.getItem(key) ?? sessionStorage.getItem(key);
}

export default function CreatedPage() {
  const params = useParams();
  const slug = params.slug as string;
  const storageKey = `doc_${slug}`;
  const stored = useSyncExternalStore(
    subscribeToStorage,
    () => readStoredCreds(storageKey),
    () => null
  );
  const creds = useMemo<DocCredentials | null>(() => {
    if (!stored) return null;
    try {
      return JSON.parse(stored) as DocCredentials;
    } catch {
      return null;
    }
  }, [stored]);
  const [copied, setCopied] = useState<string | null>(null);

  // Migrate from sessionStorage to localStorage if needed. Write-only effect:
  // no setState, so it can't trigger cascading renders.
  useEffect(() => {
    if (stored && !localStorage.getItem(storageKey)) {
      localStorage.setItem(storageKey, stored);
      sessionStorage.removeItem(storageKey);
    }
  }, [stored, storageKey]);

  function copyToClipboard(text: string, label: string) {
    navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(null), 2000);
  }

  if (!creds) {
    return (
      <>
        <Nav />
        <main className="panel-page">
          <h1>These keys are gone</h1>
          <p>
            They are only kept in the browser that created the doc, and this one
            doesn&rsquo;t have them.
          </p>
          <Link href="/new" className="btn-primary">
            Start a new draft
          </Link>
        </main>
      </>
    );
  }

  const secrets = [
    {
      id: "url",
      name: "Link to share",
      use: creds.share_url
        ? "Anyone with this link can read the doc."
        : "Anyone can read the doc here.",
      value: creds.share_url || creds.url,
    },
    {
      id: "magic_token",
      name: "Edit token",
      use: "Lets you, or an agent, edit and delete the doc. Keep it private.",
      value: creds.magic_token,
    },
    {
      id: "api_key",
      name: "API key",
      use: "Reads and posts notes, reviews and reactions over the API.",
      value: creds.api_key,
    },
  ];

  return (
    <>
      <Nav />
      <main className="page">
        <h1>Your draft is up</h1>
        <p className="page-lead">
          Save the token and key now. They can&rsquo;t be shown again.
        </p>

        <div className="secrets">
          {secrets.map(({ id, name, use, value }) => (
            <div key={id} className="secret">
              <h3>{name}</h3>
              <p>{use}</p>
              <div>
                <code>{value}</code>
                <button
                  type="button"
                  className="btn-ghost btn-small"
                  onClick={() => copyToClipboard(value, id)}
                >
                  {copied === id ? "Copied" : "Copy"}
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="hero-actions">
          <Link href={`/share/${slug}`} className="btn-primary">
            Open the doc
          </Link>
          <Link
            href={`/share/${slug}/edit?token=${encodeURIComponent(creds.magic_token)}`}
            className="btn-ghost"
          >
            Edit
          </Link>
          <Link href="/new" className="btn-ghost">
            Start another
          </Link>
        </div>
      </main>
    </>
  );
}
