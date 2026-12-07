import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Lock, Search, X } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { searchExplore, togglePostLike, type FeedPost } from "@/lib/hello-api";
import { formatCompactCount } from "@/lib/sample-assets";
import { useAuth } from "@/lib/auth";
import { MediaImage } from "@/components/MediaImage";
import { PostCard } from "@/components/PostCard";
import { CommentDrawer } from "@/components/CommentDrawer";

export const Route = createFileRoute("/explore")({
  head: () => ({
    meta: [
      { title: "Explore & Search — Hello App" },
      { name: "description", content: "Find people and trending posts across Hello App." },
      { property: "og:title", content: "Explore & Search — Hello App" },
      { property: "og:description", content: "Find people and trending posts across Hello App." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ExplorePage,
});

function ExplorePage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [query, setQuery] = useState("");
  const [commentPost, setCommentPost] = useState<FeedPost | null>(null);

  const exploreQuery = useQuery({
    queryKey: ["explore", query.trim(), user?.id ?? "anon"],
    queryFn: () => searchExplore(query, user?.id),
  });

  const likeMutation = useMutation({
    mutationFn: async (post: FeedPost) => {
      if (!user) throw new Error("Sign in to like posts.");
      await togglePostLike(post.id, user.id, post.likedByMe);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["explore"] });
      queryClient.invalidateQueries({ queryKey: ["feed-posts"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const profiles = exploreQuery.data?.profiles ?? [];
  const posts = exploreQuery.data?.posts ?? [];

  return (
    <div className="p-3.5 space-y-5">
      <div className="relative">
        <Search className="h-4 w-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search people, shayari, Hindi, Bhojpuri..."
          className="pl-10 pr-9 h-11 rounded-full bg-card border-border"
          aria-label="Search users and posts"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <section className="space-y-2.5">
        <h1 className="font-display text-sm font-bold text-muted-foreground uppercase tracking-wide">
          {query.trim() ? "Matching People" : "Popular Profiles"}
        </h1>
        {profiles.length === 0 && !exploreQuery.isLoading ? (
          <p className="text-sm text-muted-foreground bg-card rounded-2xl border border-border p-4">
            No profiles matched &ldquo;{query}&rdquo;.
          </p>
        ) : (
          <div className="space-y-2">
            {profiles.map((p) => (
              <Link
                key={p.id}
                to="/u/$username"
                params={{ username: p.username }}
                className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3 transition-colors hover:bg-brand-soft/40"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <MediaImage
                    src={p.avatar_url}
                    alt={p.display_name}
                    fallbackText={p.display_name}
                    className="h-11 w-11 rounded-full object-cover ring-2 ring-primary/20 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="font-display text-sm font-bold text-foreground truncate">
                        {p.display_name}
                      </span>
                      {p.is_private && (
                        <Lock className="h-3.5 w-3.5 text-primary shrink-0" aria-label="Private account" />
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground truncate">@{p.username}</p>
                    {p.bio && <p className="text-xs text-muted-foreground truncate mt-0.5">{p.bio}</p>}
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-brand-soft px-2.5 py-1 text-[11px] font-bold text-primary">
                  {formatCompactCount(p.followers_base_count)}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-sm font-bold text-muted-foreground uppercase tracking-wide">
          {query.trim() ? "Matching Posts" : "Trending Posts"}
        </h2>
        {posts.length === 0 && !exploreQuery.isLoading ? (
          <p className="text-sm text-muted-foreground bg-card rounded-2xl border border-border p-4">
            No posts matched &ldquo;{query}&rdquo;.
          </p>
        ) : (
          <div className="space-y-3.5">
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                onLike={(p) => likeMutation.mutate(p)}
                onOpenComments={(p) => setCommentPost(p)}
              />
            ))}
          </div>
        )}
      </section>

      <CommentDrawer post={commentPost} onClose={() => setCommentPost(null)} />
    </div>
  );
}