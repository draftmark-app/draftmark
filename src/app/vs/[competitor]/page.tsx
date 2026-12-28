import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Nav from "@/components/Nav";
import SiteFooter from "@/components/SiteFooter";
import {
  comparisonSlugs,
  getComparison,
} from "@/lib/comparisons";

type Props = {
  params: Promise<{ competitor: string }>;
};

export function generateStaticParams() {
  return comparisonSlugs.map((competitor) => ({ competitor }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { competitor } = await params;
  const c = getComparison(competitor);
  if (!c) return { title: "Not found" };
  return {
    title: `Draftmark vs ${c.competitor}`,
    description: c.metaDescription,
    alternates: { canonical: `/vs/${c.slug}` },
    openGraph: {
      title: `Draftmark vs ${c.competitor}`,
      description: c.ogDescription,
    },
  };
}

function Cell({ value }: { value: string }) {
  if (value === "yes")
    return (
      <span role="img" aria-label="Yes">
        &#10003;
      </span>
    );
  if (value === "no")
    return (
      <span role="img" aria-label="No">
        &mdash;
      </span>
    );
  return <>{value}</>;
}

export default async function ComparisonPage({ params }: Props) {
  const { competitor } = await params;
  const c = getComparison(competitor);
  if (!c) notFound();

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: c.faq.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };


  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <Nav />
      <main>

      <section className="page-hero page-hero-wide">
        <div>
          <h1>
            Draftmark vs
            <br />
            <mark>{c.competitor}</mark>
          </h1>
          <p className="hero-desc">{c.heroDesc}</p>
          <div className="hero-actions">
            <Link href="/new" className="btn-primary">
              Try Draftmark
            </Link>
            <Link href="/docs" className="btn-ghost">
              Read the API docs
            </Link>
          </div>
        </div>
      </section>

      {/* COMPARISON TABLE */}
      <section className="section">
        <h2 className="section-title">Feature comparison</h2>
        <div className="table-scroll">
          <table className="compare">
            <thead>
              <tr>
                <th>Feature</th>
                <th className="self">Draftmark</th>
                <th>{c.competitor}</th>
              </tr>
            </thead>
            <tbody>
              {c.rows.map((row) => (
                <tr key={row.feature}>
                  <th scope="row">{row.feature}</th>
                  <td className="self">
                    <Cell value={row.draftmark} />
                  </td>
                  <td>
                    <Cell value={row.competitor} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* WHY */}
      <section className="section">
        <h2 className="section-title">{c.whyLabel}</h2>
        <div className="points">
          {c.whyCards.map((card) => (
            <div key={card.title}>
              <h3>{card.title}</h3>
              <p>{card.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="section">
        <h2 className="section-title">Questions</h2>
        <div className="points">
          {c.faq.map((item) => (
            <div key={item.q}>
              <h3>{item.q}</h3>
              <p>{item.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="closing">
        <h2>{c.cta}</h2>
        <div className="hero-actions">
          <Link href="/new" className="btn-primary">
            Try Draftmark
          </Link>
          <Link href="/docs" className="btn-ghost">
            Read the API docs
          </Link>
        </div>
      </section>
      </main>

      <SiteFooter />
    </>
  );
}
