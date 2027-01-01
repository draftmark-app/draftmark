import Link from "next/link";
import { rumboLabsUrl } from "@/lib/rumbo-labs";
import Logo from "./Logo";

const COLUMNS: { title: string; links: [label: string, href: string][] }[] = [
  {
    title: "Tools",
    links: [
      ["CLI", "/cli"],
      ["VS Code extension", "/vscode"],
      ["Claude Code skill", "/skill"],
      ["API reference", "/api-docs"],
      ["npm package", "https://www.npmjs.com/package/draftmark"],
    ],
  },
  {
    title: "Use it for",
    links: [
      ["Agent plans", "/agents"],
      ["Prompts", "/prompts"],
      ["RFCs", "/rfcs"],
      ["Writing", "/writing"],
      ["Sharing markdown", "/share-markdown-online"],
      ["Open Knowledge Format", "/okf"],
    ],
  },
  {
    title: "Compare",
    links: [
      ["GitHub Gist", "/vs/github-gist"],
      ["HackMD", "/vs/hackmd"],
      ["StackEdit", "/vs/stackedit"],
    ],
  },
  {
    title: "About",
    links: [
      ["Docs", "/docs"],
      ["Pricing", "/#pricing"],
      ["About", "/about"],
      ["Privacy", "/privacy"],
      ["Terms", "/terms"],
    ],
  },
  {
    title: "Also from Rumbo Labs",
    links: [
      ["PixelVault: media hosting for agents", rumboLabsUrl("pixelvault", "footer")],
      ["ContentVitals: SEO fixes as pull requests", rumboLabsUrl("contentvitals", "footer")],
      ["JobLane: help with job applications", rumboLabsUrl("joblane", "footer")],
      ["About the studio", rumboLabsUrl("rumbolabs", "footer")],
    ],
  },
];

export default function SiteFooter() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div>
          <Logo />
          <p>
            Open source under the{" "}
            <a
              href="https://github.com/draftmark-app/draftmark"
              target="_blank"
              rel="noopener noreferrer"
            >
              MIT license
            </a>
            . Write to{" "}
            <a href="mailto:hello@draftmark.app">hello@draftmark.app</a>.
          </p>
        </div>
        {COLUMNS.map(({ title, links }) => (
          <div key={title}>
            <h2>{title}</h2>
            <ul>
              {links.map(([label, href]) => (
                <li key={href}>
                  {href.startsWith("http") ? (
                    <a href={href} target="_blank" rel="noopener noreferrer">
                      {label}
                    </a>
                  ) : (
                    <Link href={href}>{label}</Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </footer>
  );
}
