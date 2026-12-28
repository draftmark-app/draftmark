"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";

export default function Nav() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => setLoggedIn(!!data.user))
      .catch(() => {});
  }, []);

  return (
    <nav className="nav" aria-label="Main">
      <Logo />
      <button
        type="button"
        className="nav-toggle"
        aria-expanded={open}
        aria-controls="nav-links"
        onClick={() => setOpen(!open)}
      >
        {open ? "Close" : "Menu"}
      </button>
      <div className="nav-links" id="nav-links" data-open={open || undefined}>
        <Link href="/docs">Docs</Link>
        <Link href="/api-docs">API</Link>
        <Link href="/cli">CLI</Link>
        <Link href="/agents">Agents</Link>
        <Link href="/explore">Explore</Link>
        <div className="nav-account">
          <ThemeToggle />
          <a
            href="https://github.com/draftmark-app/draftmark"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
          {loggedIn ? (
            <Link href="/dashboard">Dashboard</Link>
          ) : (
            <Link href="/login">Sign in</Link>
          )}
          <Link href="/new" className="btn-primary">
            Start a draft
          </Link>
        </div>
      </div>
    </nav>
  );
}
