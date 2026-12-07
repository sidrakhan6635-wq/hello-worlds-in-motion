import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addPostComment, fetchPostComments, type FeedPost } from "@/lib/hello-api";
import { useAuth } from "@/lib/auth";
import { MediaImage } from "./MediaImage";

interface CommentDrawerProps {
  post: FeedPost | null;
  onClose: () => void;
}

export function CommentDrawer({ post, onClose }: CommentDrawerProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [text, setText] = useState("");

  const commentsQuery = useQuery({
    queryKey: ["post-comments", post?.id],
    queryFn: () => fetchPostComments(post!.id),
    enabled: Boolean(post?.id),
  });

  const mutation = useMutation({
    mutationFn: async () => {
      if (!post || !user) throw new Error("Sign in to comment.");
      await addPostComment(post.id, user.id, text);
    },
    onSuccess: () => {
      setText("");
      queryClient.invalidateQueries({ queryKey: ["post-comments", post?.id] });
      queryClient.invalidateQueries({ queryKey: ["feed-posts"] });
      queryClient.invalidateQueries({ queryKey: ["explore"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    mutation.mutate();
  };

  return (
    <Drawer open={Boolean(post)} onOpenChange={(open) => !open && onClose()}>
      <DrawerContent className="mx-auto max-w-[430px] max-h-[82vh] flex flex-col">
        <DrawerHeader className="border-b border-border pb-3">
          <DrawerTitle className="font-display text-base">
            Comments ({commentsQuery.data?.length ?? post?.commentsCount ?? 0})
          </DrawerTitle>
        </DrawerHeader>

        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 min-h-[180px]">
          {commentsQuery.isLoading ? (
            <p className="text-center text-sm text-muted-foreground py-8">Loading comments...</p>
          ) : (commentsQuery.data?.length ?? 0) === 0 ? (
            <p className="text-center text-sm text-muted-foreground py-8">
              Be the first to share a comment!
            </p>
          ) : (
            commentsQuery.data!.map((c) => (
              <div key={c.id} className="flex items-start gap-2.5">
                <Link to="/u/$username" params={{ username: c.author.username }} onClick={onClose}>
                  <MediaImage
                    src={c.author.avatar_url}
                    alt={c.author.display_name}
                    fallbackText={c.author.display_name}
                    className="h-8 w-8 rounded-full object-cover shrink-0"
                  />
                </Link>
                <div className="flex-1 rounded-2xl bg-muted/70 px-3 py-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-xs font-bold text-foreground">
                      {c.author.display_name}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm text-foreground break-words">{c.content}</p>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="border-t border-border p-3 bg-card">
          {user ? (
            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <Input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Write a comment..."
                className="rounded-full"
                maxLength={400}
              />
              <Button
                type="submit"
                size="icon"
                disabled={!text.trim() || mutation.isPending}
                className="rounded-full shrink-0 bg-hello-gradient text-primary-foreground"
                aria-label="Send comment"
              >
                <Send className="h-4 w-4" />
              </Button>
            </form>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">Sign in to join the conversation</span>
              <Button asChild size="sm" className="rounded-full bg-hello-gradient text-primary-foreground">
                <Link to="/auth" onClick={onClose}>Sign In</Link>
              </Button>
            </div>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}