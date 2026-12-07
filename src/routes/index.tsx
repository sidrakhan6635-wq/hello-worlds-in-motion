import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { fetchFeedPosts, togglePostLike, type FeedPost } from "@/lib/hello-api";
import { FEED_TABS, type FeedTab } from "@/lib/sample-assets";
import { useAuth } from "@/lib/auth";
import { PostCard } from "@/components/PostCard";
import { CommentDrawer } from "@/components/CommentDrawer";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Hello App — Home Feed" },
      {
        name: "description",
        content: "Explore trending Hindi, English, Bhojpuri posts, shayari, and photos on Hello App.",
      },
      { property: "og:title", content: "Hello App — Home Feed" },
      {
        property: "og:description",
        content: "Explore trending Hindi, English, Bhojpuri posts, shayari, and photos on Hello App.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomeFeedPage,
});

function HomeFeedPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<FeedTab>("For You");
  const [commentPost, setCommentPost] = useState<FeedPost | null>(null);

  const feedQuery = useQuery({
    queryKey: ["feed-posts", activeTab, user?.id ?? "anon"],
    queryFn: () => fetchFeedPosts(activeTab, user?.id),
  });

  const likeMutation = useMutation({
    mutationFn: async (post: FeedPost) => {
      if (!user) throw new Error("Sign in to like posts.");
      await togglePostLike(post.id, user.id, post.likedByMe);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["feed-posts"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <div>
      <div className="sticky top-14 z-20 bg-card/95 backdrop-blur-md border-b border-border px-3 py-2">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar" role="tablist">
          {FEED_TABS.map((tab) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab)}
                className={`shrink-0 rounded-full px-4 py-1.5 font-display text-xs font-bold transition-all ${
                  active
                    ? "bg-hello-gradient text-primary-foreground shadow-fab"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-3 space-y-3.5">
        {feedQuery.isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-64 rounded-2xl bg-card border border-border animate-pulse" />
            ))}
          </div>
        ) : (feedQuery.data?.length ?? 0) === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center">
            <p className="font-display font-bold text-foreground">No posts in {activeTab} yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Tap the orange + button below to share the first one!
            </p>
          </div>
        ) : (
          feedQuery.data!.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onLike={(p) => likeMutation.mutate(p)}
              onOpenComments={(p) => setCommentPost(p)}
            />
          ))
        )}
      </div>

      <CommentDrawer post={commentPost} onClose={() => setCommentPost(null)} />
    </div>
  );
}
