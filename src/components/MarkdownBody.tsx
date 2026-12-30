import type { ComponentType, ReactNode } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { slugify, type MarkdownDocument, type MarkdownNode } from "@/lib/markdown-document";
import CollapsibleSection from "./CollapsibleSection";
import CopyButton from "./CopyButton";
import MermaidDiagram from "./MermaidDiagram";

function textContent(node: ReactNode): string {
  if (typeof node === "string") return node;
  if (typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textContent).join("");
  if (node && typeof node === "object" && "props" in node) {
    const props = node.props as { children?: ReactNode };
    return textContent(props.children);
  }
  return "";
}

type ElementProps = {
  children?: ReactNode;
  className?: string;
  href?: string;
  title?: string;
  "data-line"?: number;
};

type Components = Record<string, ComponentType<ElementProps>>;

function headingAs(Tag: "h2" | "h3") {
  return function Heading({ children, "data-line": line }: ElementProps) {
    const id = slugify(textContent(children));
    return (
      <Tag id={id} data-line={line}>
        <a href={`#${id}`} className="heading-anchor">#</a>
        {children}
      </Tag>
    );
  };
}

const components: Components = {
  a({ href, children, title }) {
    // User-authored content is untrusted: never hand it dofollow link equity.
    // External links get ugc + nofollow; in-page anchors stay plain.
    const isExternal = typeof href === "string" && /^https?:\/\//i.test(href);
    if (!isExternal) {
      return (
        <a href={href} title={title}>
          {children}
        </a>
      );
    }
    return (
      <a
        href={href}
        title={title}
        target="_blank"
        rel="nofollow ugc noopener noreferrer"
      >
        {children}
      </a>
    );
  },
  h2: headingAs("h2"),
  h3: headingAs("h3"),
  code({ className, children, ...props }) {
    if (/language-(\w+)/.exec(className || "")?.[1] === "mermaid") {
      return <MermaidDiagram chart={textContent(children).replace(/\n$/, "")} />;
    }
    return (
      <code className={className} {...props}>
        {children}
      </code>
    );
  },
  pre({ children, "data-line": line }) {
    return (
      <div className="code-block-wrapper">
        <CopyButton code={textContent(children).replace(/\n$/, "")} />
        <pre data-line={line}>{children}</pre>
      </div>
    );
  },
};

// With `demoteH1`, in-content H1s render as H2s so a page whose template already
// owns the single <h1> (the doc title) never emits a second one.
const componentsWithDemotedH1: Components = { ...components, h1: headingAs("h2") };

function toReact(nodes: MarkdownNode[], active: Components): ReactNode {
  const children = nodes.map((node) => {
    if (typeof node === "string") return node;
    const [tag, props, ...inner] = node;
    if (inner.length === 0) return jsx(active[tag] ?? tag, props);
    return jsx(active[tag] ?? tag, { ...props, children: toReact(inner, active) });
  });
  // `jsxs` tells React that this list never changes, so it needs no keys.
  return children.length === 1 ? children[0] : jsxs(Fragment, { children });
}

/** Shows parsed markdown. Works on the server and in the browser. */
export default function MarkdownBody({
  document,
  demoteH1 = false,
}: {
  document: MarkdownDocument;
  demoteH1?: boolean;
}) {
  const active = demoteH1 ? componentsWithDemotedH1 : components;

  return (
    <div className="markdown-body">
      {toReact(document.preamble, active)}
      {document.sections.map((section) => (
        <CollapsibleSection
          key={section.line}
          id={section.headingId}
          line={section.line}
          label={section.headingText}
          heading={toReact(section.heading, active)}
        >
          {toReact(section.body, active)}
        </CollapsibleSection>
      ))}
    </div>
  );
}
