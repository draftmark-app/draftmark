import Link from "next/link";

/** The name with "mark" underlined in red pen. */
export default function Logo() {
  return (
    <Link href="/" className="logo">
      draftmark
      <svg viewBox="0 0 90 10" aria-hidden="true">
        <path d="M2 6c18-5 34 3 50-1s24-2 35 0" />
      </svg>
    </Link>
  );
}
