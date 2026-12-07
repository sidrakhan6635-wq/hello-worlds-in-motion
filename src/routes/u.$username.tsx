import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { fetchProfileDetail } from "@/lib/hello-api";
import { ProfileView } from "@/components/ProfileView";

export const Route = createFileRoute("/u/$username")({
  head: ({ params }) => ({
    meta: [
      { title: `@${params.username} — Hello App` },
      { name: "description", content: `View @${params.username}'s profile and posts on Hello App.` },
      { property: "og:title", content: `@${params.username} — Hello App` },
      { property: "og:description", content: `View @${params.username}'s profile and posts on Hello App.` },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: UserProfilePage,
});

function UserProfilePage() {
  const { username } = Route.useParams();
  const { user } = useAuth();

  const detailQuery = useQuery({
    queryKey: ["profile-detail", username, user?.id ?? "anon"],
    queryFn: () => fetchProfileDetail({ username }, user?.id),
  });

  if (detailQuery.isLoading) {
    return (
      <div className="p-4 space-y-4">
        <div className="h-40 rounded-2xl bg-card border border-border animate-pulse" />
        <div className="h-24 rounded-2xl bg-card border border-border animate-pulse" />
      </div>
    );
  }

  if (!detailQuery.data) {
    return (
      <div className="p-8 text-center space-y-3">
        <h1 className="font-display text-lg font-bold text-foreground">Profile not found</h1>
        <p className="text-sm text-muted-foreground">No account exists for @{username}.</p>
        <Link to="/explore" className="inline-flex items-center gap-1 text-sm font-bold text-primary">
          <ArrowLeft className="h-4 w-4" /> Back to Explore
        </Link>
      </div>
    );
  }

  const isOwn = Boolean(user && user.id === detailQuery.data.profile.id);
  return <ProfileView detail={detailQuery.data} isOwnProfile={isOwn} />;
}