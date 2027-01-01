/** Shown when someone without an account posts a link or image from another website. */
export default function LinkNeedsAccount({ link }: { link: string }) {
  return (
    <>
      To keep spam out, you need an account to use links or images from other
      websites, like{" "}
      <span className="blocked-link">{link}</span>.{" "}
      {/* A new tab, so the text here isn't lost. */}
      <a href="/login" target="_blank">
        Sign in
      </a>{" "}
      in a new tab, then come back and try again.
    </>
  );
}
