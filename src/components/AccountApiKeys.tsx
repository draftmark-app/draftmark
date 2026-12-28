"use client";

import { useState, useEffect, useCallback } from "react";

type ApiKey = {
  id: string;
  name: string;
  last_used_at: string | null;
  created_at: string;
};

function readAndClearWelcomeCookie(): string | null {
  const match = document.cookie.match(/(?:^|;\s*)draftmark_welcome_key=([^;]*)/);
  if (match) {
    // Clear the cookie
    document.cookie =
      "draftmark_welcome_key=; path=/; max-age=0; samesite=lax";
    return decodeURIComponent(match[1]);
  }
  return null;
}

export default function AccountApiKeys() {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [newKeyName, setNewKeyName] = useState("");
  const [creating, setCreating] = useState(false);
  // Map of key id → raw key value (only available at creation time)
  const [rawKeys, setRawKeys] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadKeys = useCallback(async () => {
    const res = await fetch("/api/v1/account/api-keys");
    if (res.ok) {
      const data = await res.json();
      setKeys(data.api_keys);
      return data.api_keys as ApiKey[];
    }
    return [];
  }, []);

  useEffect(() => {
    async function init() {
      const loaded = await loadKeys();
      // Check for welcome cookie (new user's first key)
      const welcomeKey = readAndClearWelcomeCookie();
      if (welcomeKey && loaded.length > 0) {
        // Keys come newest first; the default key is the first one made.
        const defaultKey = loaded[loaded.length - 1];
        setRawKeys({ [defaultKey.id]: welcomeKey });
      }
    }
    init();
  }, [loadKeys]);

  async function handleCreate() {
    setCreating(true);
    try {
      const res = await fetch("/api/v1/account/api-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newKeyName || "Default key" }),
      });
      if (res.ok) {
        const data = await res.json();
        setNewKeyName("");
        setRawKeys((prev) => ({ ...prev, [data.id]: data.api_key }));
        await loadKeys();
      }
    } finally {
      setCreating(false);
    }
  }

  async function handleRevoke(id: string) {
    const res = await fetch(`/api/v1/account/api-keys/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setKeys((prev) => prev.filter((k) => k.id !== id));
      setRawKeys((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  }

  function handleCopy(id: string) {
    const raw = rawKeys[id];
    if (!raw) return;
    navigator.clipboard.writeText(raw);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  return (
    <>
      {keys.map((key) => (
        <div key={key.id} className="key-row">
          <div>
            <b>{key.name}</b>
            <small>
              {key.last_used_at
                ? `Last used ${new Date(key.last_used_at).toLocaleDateString()}`
                : `Created ${new Date(key.created_at).toLocaleDateString()}, not used yet`}
            </small>
          </div>
          {rawKeys[key.id] && (
            <button
              type="button"
              className="btn-ghost btn-small"
              onClick={() => handleCopy(key.id)}
            >
              {copiedId === key.id ? "Copied" : "Copy"}
            </button>
          )}
          <button
            type="button"
            className="text-btn"
            aria-label={`Revoke ${key.name}`}
            onClick={() => handleRevoke(key.id)}
          >
            Revoke
          </button>
          {rawKeys[key.id] && <code>{rawKeys[key.id]}</code>}
        </div>
      ))}

      <form
        className="key-create"
        onSubmit={(e) => {
          e.preventDefault();
          handleCreate();
        }}
      >
        <input
          type="text"
          className="input"
          aria-label="Key name (optional)"
          placeholder="Key name (optional)"
          value={newKeyName}
          onChange={(e) => setNewKeyName(e.target.value)}
        />
        <button type="submit" className="btn-ghost" disabled={creating}>
          {creating ? "Creating…" : "Create key"}
        </button>
      </form>
    </>
  );
}
