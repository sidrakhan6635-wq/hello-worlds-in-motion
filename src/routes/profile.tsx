import { createFileRoute, Link, useHydrated } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { fetchProfileDetail } from "@/lib/hello-api";
import { ProfileView } from "@/components/ProfileView";
import { HelloLogo } from "@/components/HelloLogo";
import { LegalLinks } from "@/components/LegalLinks";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "My Profile — Hello App" },
      { name: "description", content: "Manage your Hello App profile, cover photo, DP, privacy, and posts." },
      { property: "og:title", content: "My Profile — Hello App" },
      { property: "og:description", content: "Manage your Hello App profile, cover photo, DP, privacy, and posts." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MyProfilePage,
});

function MyProfilePage() {
  const hydrated = useHydrated();
  const { user, isLoading: authLoading } = useAuth();

  const detailQuery = useQuery({
    queryKey: ["profile-detail", "me", user?.id],
    queryFn: () => {
      if (!user) return null;
      return fetchProfileDetail({ id: user.id }, user.id);
    },
    enabled: Boolean(user?.id),
  });

  if (!hydrated || authLoading || (user && detailQuery.isLoading)) {
    return (
      <div className="p-4 space-y-4">
        <div className="h-40 rounded-2xl bg-card border border-border animate-pulse" />
        <div className="h-24 rounded-2xl bg-card border border-border animate-pulse" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="p-6 text-center space-y-5 mt-12">
        <div className="flex justify-center">
          <HelloLogo size="lg" showSubtitle />
        </div>
        <p className="text-sm text-muted-foreground max-w-xs mx-auto">
          Sign in to customize your DP and cover photo, switch between Public and Private account, and share posts.
        </p>
        <Button asChild className="rounded-full bg-hello-gradient text-primary-foreground shadow-fab px-8 h-11 font-display font-bold">
          <Link to="/auth">Sign In / Sign Up</Link>
        </Button>
        <LegalLinks />
      </div>
    );
  }

  if (!detailQuery.data) {
    return (
      <div className="p-6 text-center text-sm text-muted-foreground">
        Setting up your profile...
      </div>
    );
  }

  return <ProfileView detail={detailQuery.data} isOwnProfile />;
}