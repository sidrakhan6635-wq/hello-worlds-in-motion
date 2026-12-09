import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalLinks } from "@/components/LegalLinks";
export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — Hello App" },
      {
        name: "description",
        content:
          "How Hello App handles account information, posts, messages and visitor analytics.",
      },
      { property: "og:title", content: "Privacy Policy — Hello App" },
      {
        property: "og:description",
        content: "Privacy, account deletion and data choices on Hello App.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PrivacyPage,
});
function PrivacyPage() {
  return (
    <article className="p-5 space-y-6 text-sm leading-relaxed text-foreground">
      <header>
        <h1 className="font-display text-2xl font-bold">Privacy Policy</h1>
        <p className="text-xs text-muted-foreground mt-2">Effective December 8, 2026</p>
      </header>
      <section className="space-y-2">
        <h2 className="font-display text-lg font-bold">Information you share</h2>
        <p>
          Hello App stores your account sign-in information, profile name, username, bio, profile
          and cover photos, privacy preferences, posts, comments, likes, follows, reports, blocks,
          and text and photo messages. Lovable Cloud provides account services, database storage and
          photo hosting for us. Passwords are handled by the account service and are not displayed
          to other users.
        </p>
        <p>
          Public posts and profiles may be viewed by visitors. Private posts are limited to you and
          approved followers. Direct messages are accessible to their participants through the app;
          they are not end-to-end encrypted. Blocking restricts posts, follows and messages between
          accounts. Reports are not visible to the reported author.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-lg font-bold">Photos and sharing</h2>
        <p>
          Gallery uploads happen when you select and submit a photo. Uploaded photos are held in
          protected storage and authorized viewers receive temporary links. Other people can save or
          share content they can access; deleting your account cannot remove copies they have saved.
          WhatsApp or your device's share sheet receives the content you choose to share, subject to
          that service's own privacy practices.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-lg font-bold">Visitor analytics</h2>
        <p>
          Lovable's analytics uses no cookies, stores nothing on your device, does not keep IP
          addresses and does not identify visitors. Lovable collects this data for us.{" "}
          <a
            className="text-primary underline"
            href="https://lovable.dev/privacy"
            target="_blank"
            rel="noreferrer"
          >
            Lovable's privacy policy
          </a>{" "}
          explains how it handles it.
        </p>
        <p>
          It records pages visited, where visitors came from, country, browser, operating system and
          device type, time on page, page load speed, errors, and clicks on buttons and links.
          Detailed data is kept for 90 days and daily summaries for a year.
        </p>
        <p>
          We record clicks and other actions for every visitor, unless your browser sends a Global
          Privacy Control signal.
        </p>
        <p>
          We count basic visit statistics for every visitor: pages visited, time on page, page speed
          and errors. This uses no cookies and doesn't identify you.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-lg font-bold">Necessary storage and services</h2>
        <p>
          Our hosting provider sets one strictly necessary cookie. It makes sure every page you load
          comes from the same version of the site. It holds no information about you and expires
          within 7 days.
        </p>
        <p>
          The account service stores a sign-in session in your browser to keep you signed in. Google
          Fonts receives requests for the fonts used on these pages, including network information
          such as your IP address. Error information may be sent to Lovable to diagnose failed
          pages.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-lg font-bold">Child Safety &amp; Zero-Tolerance Policy (CSAE)</h2>
        <p>
          Hello App is strictly for users aged 18 and above. We maintain a zero-tolerance policy
          against Child Sexual Abuse and Exploitation (CSAE). Any content or account that exploits
          or endangers children will be removed and may be reported to the relevant authorities.
        </p>
        <p>
          If you see suspicious content, report it using the in-app Report button on the post, or
          email us at{" "}
          <a href="mailto:khansafeera678@gmail.com" className="underline">
            khansafeera678@gmail.com
          </a>
          .
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-lg font-bold">Your choices and account deletion</h2>
        <p>
          You can edit your profile, change account privacy, block or unblock accounts, and submit
          post reports. Account data is retained while your account exists. In Profile settings,
          Delete Account permanently removes your account, profile, posts, messages involving your
          account, interactions, reports, blocks and uploaded photos. Saved copies held by others
          and separate hosting analytics are not removed by this action.
        </p>
                <p>
          For privacy questions, account support, or safety concerns, contact us at: <a href="mailto:khansafeera678@gmail.com" className="underline">khansafeera678@gmail.com</a>
        </p>

        
          
      
        <Link to="/profile" className="text-primary underline">
          Go to Profile
        </Link>
      </section>
      <LegalLinks />
    </article>
  );
}
