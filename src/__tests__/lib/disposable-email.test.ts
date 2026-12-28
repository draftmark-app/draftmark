import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const fetchMock = vi.fn<typeof fetch>();
const okList = () => Promise.resolve(new Response("mailinator.com\nthrowaway.io\nzz.dev"));

// The list is kept between calls, so each test starts with a fresh module.
async function load() {
  vi.resetModules();
  return (await import("@/lib/disposable-email")).isDisposableEmail;
}

beforeEach(() => {
  vi.stubEnv("DISPOSABLE_EMAIL_LIST_URL", "https://lists.example.com/domains.txt");
  vi.stubGlobal("fetch", fetchMock.mockReset().mockImplementation(okList));
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("isDisposableEmail", () => {
  it("matches listed domains and their subdomains only", async () => {
    const isDisposable = await load();
    for (const domain of ["mailinator.com", "throwaway.io", "zz.dev", "a.b.mailinator.com", "mailinator.com."]) {
      expect(await isDisposable(`x@${domain}`), domain).toBe(true);
    }
    for (const domain of ["gmail.com", "notmailinator.com", "mailinator.com.br", "mailinator.co", "dev"]) {
      expect(await isDisposable(`x@${domain}`), domain).toBe(false);
    }
  });

  it("lets people in when the list can't be loaded, and tries again next time", async () => {
    const isDisposable = await load();
    fetchMock.mockRejectedValueOnce(new Error("offline"));
    expect(await isDisposable("x@mailinator.com")).toBe(false);
    fetchMock.mockResolvedValueOnce(new Response("not found", { status: 404 }));
    expect(await isDisposable("x@mailinator.com")).toBe(false);
    expect(await isDisposable("x@mailinator.com")).toBe(true);
  });

  it("refreshes the list after a day, and keeps the old one if that fails", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const isDisposable = await load();
    await isDisposable("x@gmail.com");
    await isDisposable("x@gmail.com");
    expect(fetchMock).toHaveBeenCalledTimes(1);

    vi.setSystemTime(Date.now() + 25 * 60 * 60 * 1000);
    fetchMock.mockRejectedValueOnce(new Error("offline"));
    expect(await isDisposable("x@mailinator.com")).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("does nothing unless a list is configured", async () => {
    vi.stubEnv("DISPOSABLE_EMAIL_LIST_URL", "");
    const isDisposable = await load();
    expect(await isDisposable("x@mailinator.com")).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
