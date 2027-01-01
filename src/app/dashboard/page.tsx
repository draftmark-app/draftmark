"use client";

import { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Nav from "@/components/Nav";
import { count } from "@/lib/format";
import AccountApiKeys from "@/components/AccountApiKeys";

type Doc = {
  slug: string;
  seo_slug: string | null;
  title: string | null;
  visibility: string;
  status: string;
  share_token: string | null;
  views_count: number;
  comments_count: number;
  reviews_count: number;
  created_at: string;
  updated_at: string;
};

export default function DashboardPage() {
  return (
    <Suspense fallback={<Loading />}>
      <DashboardContent />
    </Suspense>
  );
}

function Loading() {
  return (
    <>
      <Nav />
      <main className="page">
        <p className="muted">Loading…</p>
      </main>
    </>
  );
}

function DashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isWelcome = searchParams.get("welcome") === "1";
  const [docs, setDocs] = useState<Doc[]>([]);
  const [loading, setLoading] = useState(true);
  const [userEmail, setUserEmail] = useState("");
  const [hasPixelVault, setHasPixelVault] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const [meRes, docsRes] = await Promise.all([
        fetch("/api/auth/me"),
        fetch("/api/v1/account/docs"),
      ]);

      if (!meRes.ok || !docsRes.ok) {
        router.push("/login");
        return;
      }

      const meData = await meRes.json();
      const docsData = await docsRes.json();

      if (!meData.user) {
        router.push("/login");
        return;
      }

      setUserEmail(meData.user.email);
      setHasPixelVault(!!meData.user.pixelvault_key);
      setDocs(docsData.docs);
      setLoading(false);
    }
    load();
  }, [router]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
  }

  async function disconnectPixelVault() {
    const res = await fetch("/api/auth/pixelvault", { method: "DELETE" });
    if (res.ok) setHasPixelVault(false);
  }

  if (loading) return <Loading />;

  return (
    <>
      <Nav />
      <main className="page">
        <div className="page-head">
          <h1>Your docs</h1>
          <Link href="/new" className="btn-primary">
            Start a draft
          </Link>
        </div>

        {docs.length === 0 ? (
          <p className="page-lead">
            Nothing here yet. Docs you create while signed in show up on this
            page.
          </p>
        ) : (
          <div className="doc-list">
            {docs.map((doc) => (
              <div key={doc.slug} className="doc-row">
                <Link href={`/share/${doc.slug}`}>
                  <h2>{doc.title || "Untitled"}</h2>
                  <span className="tag-line">
                    {doc.visibility === "private" && (
                      <span className="state-private">Private</span>
                    )}
                    {doc.status === "review_closed" && <span>Review closed</span>}
                    <span>{count(doc.comments_count, "note")}</span>
                    <span>{count(doc.reviews_count, "review")}</span>
                    <span>{count(doc.views_count, "view")}</span>
                    <span>
                      Updated {new Date(doc.updated_at).toLocaleDateString()}
                    </span>
                  </span>
                </Link>
                {doc.visibility === "private" && doc.share_token && (
                  <button
                    type="button"
                    className="text-btn"
                    onClick={() => {
                      const url = `${window.location.origin}/share/${doc.slug}?share_token=${encodeURIComponent(doc.share_token!)}`;
                      navigator.clipboard.writeText(url);
                      setCopiedSlug(doc.slug);
                      setTimeout(() => setCopiedSlug(null), 2000);
                    }}
                  >
                    {copiedSlug === doc.slug ? "Copied" : "Copy private link"}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        <section className="dash-section">
          <h2>API keys</h2>
          <p className="muted">
            {isWelcome
              ? "Your first key is ready. Copy it now, because it can't be shown again."
              : "For creating and managing docs from the CLI, a script or an agent."}
          </p>
          <AccountApiKeys />
        </section>

        {hasPixelVault && (
          <section className="dash-section">
            <h2>Images</h2>
            <p className="muted">
              Images you add to docs are stored in your PixelVault account.
              Disconnecting keeps them there.
            </p>
            <button type="button" className="text-btn" onClick={disconnectPixelVault}>
              Disconnect PixelVault
            </button>
          </section>
        )}

        <section className="dash-section">
          <h2>Account</h2>
          <p className="muted">Signed in as {userEmail}</p>
          <button type="button" className="text-btn" onClick={handleLogout}>
            Sign out
          </button>
        </section>
      </main>
    </>
  );
}
