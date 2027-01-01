import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { visit } from "unist-util-visit";
import { IMAGE_HOST } from "./image-host";

// The same parser that renders docs, so this agrees with what readers can click.
const parser = unified().use(remarkParse).use(remarkGfm).freeze();

// Parsing takes seconds for the largest docs, so skip it when no link can lead
// elsewhere. Escapes (\\), entities (&) and tabs can hide any of the others.
const MAYBE_WEB_LINK = /http|www\.|\/\/|[\\&\t]/i;
const HTML_HREF = /\bhref\s*=\s*["']?([^"'\s>]+)/gi;

const RESERVED_HOST = /(^|\.)(example\.(com|net|org)|localhost|local|internal|test|example|invalid)$/;
const PRIVATE_IP = /^(127|10|192\.168|172\.(1[6-9]|2\d|3[01]))\.[\d.]+$/;

/** Addresses that lead nowhere for a stranger, so they are no use to spammers. */
function isLocal(hostname: string): boolean {
  return !hostname.includes(".") || RESERVED_HOST.test(hostname) || PRIVATE_IP.test(hostname);
}

/**
 * The links in a markdown doc that lead to other websites, and the images that
 * readers can see (IMAGE_HOST). Leaves out links in code, other images, links to
 * `ownOrigin`, and placeholder or local addresses.
 */
export function findWebLinks(markdown: string, ownOrigin: string): Set<string> {
  const found = new Set<string>();
  if (!MAYBE_WEB_LINK.test(markdown)) return found;

  const own = new URL(ownOrigin);
  const add = (href: string) => {
    if (!URL.canParse(href, own)) return;
    const url = new URL(href, own);
    if (url.protocol !== "http:" && url.protocol !== "https:") return;
    if (url.hostname === own.hostname || isLocal(url.hostname)) return;
    found.add(url.href);
  };

  visit(parser.parse(markdown), (node) => {
    if (node.type === "link" || node.type === "definition") {
      add(node.url);
    } else if (node.type === "image") {
      if (URL.canParse(node.url, own) && new URL(node.url, own).hostname === IMAGE_HOST) add(node.url);
    } else if (node.type === "html") {
      for (const [, href] of node.value.matchAll(HTML_HREF)) add(href);
    }
  });
  return found;
}
