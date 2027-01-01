import { describe, it, expect } from "vitest";
import { findWebLinks } from "@/lib/web-links";

const find = (markdown: string) => [...findWebLinks(markdown, "https://draftmark.app")];

describe("findWebLinks", () => {
  it.each([
    ["inline link", "[buy](https://spam.io/a)"],
    ["bare address", "Go to https://spam.io/a now"],
    ["angle brackets", "<https://spam.io/a>"],
    ["reference link", "[buy][1]\n\n[1]: https://spam.io/a"],
    ["footnote", "Text[^1]\n\n[^1]: https://spam.io/a"],
    ["table cell", "| a |\n|---|\n| [buy](https://spam.io/a) |"],
    ["linked image", "[![pic](/x.png)](https://spam.io/a)"],
    ["upper-case scheme", "[buy](HTTPS://SPAM.io/a)"],
    ["encoded scheme", "[buy](&#104;ttps://spam.io/a)"],
    ["escaped scheme", "[buy](https\\:\\/\\/spam.io/a)"],
    ["scheme split by a tab", "[buy](<ht\ttps://spam.io/a>)"],
    ["no scheme, as entities", "[buy](&sol;&sol;spam.io/a)"],
    ["no scheme", "[buy](//spam.io/a)"],
    ["backslashes", "[buy](/\\\\spam.io/a)"],
    ["HTML", '<a href="https://spam.io/a">buy</a>'],
    ["unclosed inline code", "`code [buy](https://spam.io/a)"],
    ["after a code block", "```\ncode\n```\n\n[buy](https://spam.io/a)"],
  ])("finds a link: %s", (_, markdown) => {
    expect(find(markdown)).toEqual([expect.stringMatching(/^https?:\/\/spam\.io\/a$/)]);
  });

  it("finds www. addresses, which are links without a scheme", () => {
    expect(find("Visit www.spam.io today")).toEqual(["http://www.spam.io/"]);
  });

  it.each([
    ["image", "![shot](https://img.pixelvault.dev/p/a.png)"],
    ["reference image", "![shot][1]\n\n[1]: https://img.pixelvault.dev/p/a.png"],
    ["upper-case host", "![shot](https://IMG.PixelVault.dev/p/a.png)"],
    ["no scheme", "![shot](//img.pixelvault.dev/p/a.png)"],
  ])("finds an image readers can see: %s", (_, markdown) => {
    expect(find(markdown)).toEqual(["https://img.pixelvault.dev/p/a.png"]);
  });

  it.each([
    ["fenced code", "```bash\ncurl https://api.io/v1\n```"],
    ["unclosed fenced code", "```\ncurl https://api.io/v1"],
    ["indented code", "Run:\n\n    curl https://api.io/v1"],
    ["inline code", "Call `https://api.io/v1` first"],
    ["Draftmark itself", "[plan](https://draftmark.app/share/abc123)"],
    ["relative and heading links", "[a](/share/abc123) [b](#goals) [c](./other.md)"],
    ["email address", "Write to ana@acme.io or [us](mailto:us@acme.io)"],
    ["local addresses", "http://localhost:3000 http://127.0.0.1/a http://192.168.1.4 http://db:5432/x"],
    ["placeholder domains", "https://example.com/a https://api.example.com"],
    ["image that is blocked", "![chart](https://cdn.io/chart.png)"],
    ["image in code", "`![shot](https://img.pixelvault.dev/p/a.png)`"],
    ["domain in a sentence", "We moved from acme.io to Node.js"],
  ])("allows: %s", (_, markdown) => {
    expect(find(markdown)).toEqual([]);
  });

  it.each(["http://10.spam.io/", "https://localhost.spam.io/", "https://example.com.spam.io/", "https://draftmark.app.spam.io/"])(
    "isn't fooled by a domain that looks local: %s",
    (url) => expect(find(url)).toEqual([url])
  );
});
