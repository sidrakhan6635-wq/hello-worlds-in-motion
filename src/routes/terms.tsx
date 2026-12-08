import { createFileRoute } from "@tanstack/react-router";
import { LegalLinks } from "@/components/LegalLinks";
export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Use — Hello App" },
      {
        name: "description",
        content: "Community rules and account responsibilities for Hello App.",
      },
      { property: "og:title", content: "Terms of Use — Hello App" },
      {
        property: "og:description",
        content: "Rules for posts, messages and safe participation on Hello App.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TermsPage,
});
function TermsPage() {
  return (
    <article className="p-5 space-y-6 text-sm leading-relaxed text-foreground">
      <header>
        <h1 className="font-display text-2xl font-bold">Terms of Use</h1>
        <p className="text-xs text-muted-foreground mt-2">Effective December 8, 2026</p>
      </header>
      <section className="space-y-2">
        <h2 className="font-display text-lg font-bold">Your account</h2>
        <p>
          By using Hello App, you agree to these terms. Keep your sign-in details secure, provide
          information you have permission to use, and do not impersonate others. You are responsible
          for activity on your account.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-lg font-bold">Community safety</h2>
        <p>
          Do not share illegal content, threats, harassment, hate, sexual exploitation, scams, spam,
          or private information without consent. Do not evade blocks or attempt to access another
          person's account, private posts or messages. Report concerning posts and block unwanted
          contact.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-lg font-bold">Your content</h2>
        <p>
          You retain ownership of content you upload. You give Hello App permission to store and
          display it as needed to provide the service according to your privacy choices. Upload only
          content you own or have permission to share. Other users may save or share content they
          can access.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-lg font-bold">Reports and availability</h2>
        <p>
          Submitting a report does not automatically remove content or guarantee a response time.
          Hello App is not an emergency service; contact local emergency services for immediate
          danger. Availability may change, and content may be restricted when it violates these
          terms or applicable law.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-lg font-bold">Leaving Hello App</h2>
        <p>
          You can permanently delete your account in Profile settings. This removes account content
          and uploaded photos from the service, but not copies saved by other people. Please read
          the Privacy Policy for details about information handling and retention.
        </p>
      </section>
      <LegalLinks />
    </article>
  );
}
