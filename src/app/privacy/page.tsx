import Nav from "@/components/Nav";
import SiteFooter from "@/components/SiteFooter";

export const metadata = {
  title: "Privacy Policy",
  description:
    "Draftmark privacy policy. What data we collect, how we use it, and your rights.",
};

export default function PrivacyPage() {
  return (
    <>
      <Nav />

      <main className="prose">
        <h1>Privacy Policy</h1>
        <p className="page-updated">Last updated: January 2027</p>

        <h2>What we collect</h2>
        <p>
          Draftmark collects the minimum data needed to operate the service:
        </p>
        <ul>
          <li>
            <strong>Documents</strong> — the markdown content you create, along
            with titles and visibility settings.
          </li>
          <li>
            <strong>Comments</strong> — comment text and the optional display
            name you provide.
          </li>
          <li>
            <strong>Usage data</strong> — view counts, likes, and review
            markers. Likes and reviews are deduplicated using a hashed
            IP/session identifier. We do not store raw IP addresses.
          </li>
        </ul>

        <h2>Accounts</h2>
        <p>
          If you create an account, we store your email address for
          authentication (magic link login) and to associate documents with
          your account. We do not share your email with third parties.
        </p>

        <h2>Images</h2>
        <p>
          Images in documents and comments are hosted by PixelVault, another
          Rumbo Labs product. Your browser loads them from there, so PixelVault
          receives your IP address, as any website you visit does.
        </p>
        <p>
          To add images in the editor you connect a PixelVault account. Only if
          you choose to, your browser sends PixelVault the email address you
          enter and the images you add. We store a key that can upload images to
          that account and do nothing else. You can disconnect it on your docs
          page.
        </p>

        <h2>What we don&apos;t collect</h2>
        <ul>
          <li>No tracking cookies or third-party analytics.</li>
          <li>No advertising or data sales.</li>
        </ul>

        <h2>API keys &amp; tokens</h2>
        <p>
          API keys and magic tokens are stored hashed. We cannot retrieve your
          original tokens — if lost, you&apos;ll need to generate new ones.
        </p>

        <h2>Public content &amp; search engines</h2>
        <p>
          Public documents from accounts with a confirmed email can be indexed
          by search engines, through our sitemap and a public page for each
          document, once the account is a week old. Documents created without an account are kept out of search
          engines. If you delete a public document or change it to
          private, we remove it from our sitemap immediately. However, search
          engine caches may retain content for some time after deletion.
        </p>

        <h2>Data retention</h2>
        <p>
          Documents and comments are stored until you delete them. Deleted
          documents are permanently removed from our database.
        </p>

        <h2>Self-hosting</h2>
        <p>
          If you self-host Draftmark, you control all data. This policy only
          applies to the hosted version at draftmark.app.
        </p>

        <h2>Contact</h2>
        <p>
          Questions? Reach out at{" "}
          <a href="mailto:hello@draftmark.app">hello@draftmark.app</a>.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
