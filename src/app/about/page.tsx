import Nav from "@/components/Nav";
import SiteFooter from "@/components/SiteFooter";
import { rumboLabsUrl } from "@/lib/rumbo-labs";

export const metadata = {
  title: "About",
  description:
    "Draftmark is a markdown sharing platform for async collaboration between humans and AI agents. Part of Rumbo Labs.",
  openGraph: {
    title: "About Draftmark",
    description:
      "A markdown sharing platform for async collaboration between humans and AI agents.",
  },
};

export default function AboutPage() {
  return (
    <>
      <Nav />

      <main className="prose">
        <h1>About Draftmark</h1>

        <p>
          Draftmark is a markdown sharing platform designed for async
          collaboration between humans and AI agents. Write a plan, share a
          link, collect structured feedback — then feed it back into your
          workflow.
        </p>

        <h2>Why</h2>
        <p>
          Developers and AI agent workflows produce markdown documents — plans,
          RFCs, proposals, summaries — that need to be shared for review.
          Existing tools weren&apos;t built for the agent &rarr; human &rarr;
          agent handoff pattern. Draftmark is.
        </p>

        <h2>Rumbo Labs</h2>
        <p>
          Draftmark is a{" "}
          <a
            href={rumboLabsUrl("rumbolabs", "about")}
            target="_blank"
            rel="noopener noreferrer"
          >
            Rumbo Labs
          </a>{" "}
          project, a small studio that builds practical software. It also makes:
        </p>
        <ul>
          <li>
            <a
              href={rumboLabsUrl("pixelvault", "about")}
              target="_blank"
              rel="noopener noreferrer"
            >
              PixelVault
            </a>
            : image, video and audio hosting that AI agents can use.
          </li>
          <li>
            <a
              href={rumboLabsUrl("contentvitals", "about")}
              target="_blank"
              rel="noopener noreferrer"
            >
              ContentVitals
            </a>
            : small SEO fixes for your site, sent as pull requests.
          </li>
          <li>
            <a
              href={rumboLabsUrl("joblane", "about")}
              target="_blank"
              rel="noopener noreferrer"
            >
              JobLane
            </a>
            : tells you if a job fits, then tailors your CV and cover letter.
          </li>
        </ul>

        <h2>Contact</h2>
        <p>
          Reach out at{" "}
          <a href="mailto:hello@draftmark.app">hello@draftmark.app</a>.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
