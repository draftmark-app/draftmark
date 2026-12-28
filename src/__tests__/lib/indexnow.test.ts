import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { middleware } from "@/middleware";

const get = (path: string) => middleware(new NextRequest(`https://example.com${path}`));
const passes = (response: Response) => response.headers.get("x-middleware-next") === "1";

describe("IndexNow key file", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("serves only the key, and only at its own address", async () => {
    vi.stubEnv("INDEXNOW_KEY", "my-indexnow-key");
    const response = await get("/my-indexnow-key.txt");
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toMatch(/^text\/plain/);
    expect(await response.text()).toBe("my-indexnow-key");
    for (const path of ["/llms.txt", "/robots.txt", "/other-key.txt"]) expect(passes(await get(path)), path).toBe(true);
  });

  it("serves nothing without a key", async () => {
    vi.stubEnv("INDEXNOW_KEY", "");
    for (const path of ["/.txt", "/undefined.txt"]) expect(passes(await get(path)), path).toBe(true);
  });
});
