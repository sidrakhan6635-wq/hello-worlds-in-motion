import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { formatDistanceToNow } from "date-fns";
import { Download, Heart, Lock, MessageCircle, Share2 } from "lucide-react";
import { toast } from "sonner";
import type { FeedPost } from "@/lib/hello-api";
import { formatCompactCount, getStatusTheme } from "@/lib/sample-assets";
import { useMediaUrl } from "@/lib/storage";
import {
  createWatermarkedPostImage,
  downloadImageBlob,
  downloadPostMedia,
} from "@/lib/download-post";
import { MediaImage } from "./MediaImage";
import { ReportPostButton } from "./ReportPostButton";
import { BlockUserButton } from "./BlockUserButton";

interface PostCardProps {
  post: FeedPost;
  onLike: (post: FeedPost) => void;
  onOpenComments: (post: FeedPost) => void;
}

export function PostCard({ post, onLike, onOpenComments }: PostCardProps) {
  const [downloading, setDownloading] = useState(false);
  const [sharingWhatsApp, setSharingWhatsApp] = useState(false);
  const resolvedPostImage = useMediaUrl(post.image_url);
  const statusTheme = getStatusTheme(post.bg_style);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadPostMedia({
        postId: post.id,
        postType: post.post_type,
        content: post.content,
        resolvedImageUrl: resolvedPostImage,
        bgStyle: post.bg_style,
        authorName: post.author.display_name,
      });
      toast.success("Saved to your device!");
    } catch {
      toast.error("Could not download this post.");
    } finally {
      setDownloading(false);
    }
  };

  const handleWhatsAppShare = async () => {
    setSharingWhatsApp(true);
    const shareLink = `${window.location.origin}/u/${post.author.username}`;
    const shareText = `${post.content ? `${post.content}\n\n` : ""}Shared via Hello App\n${shareLink}`;
    const filename = `${resolvedPostImage ? "hello-app" : "hello-status"}-${post.id.slice(0, 8)}.png`;
    const probeFile = new File([""], filename, { type: "image/png" });
    const supportsNativeImageShare =
      typeof navigator.share === "function" &&
      typeof navigator.canShare === "function" &&
      navigator.canShare({ files: [probeFile] });
    const fallbackWindow = supportsNativeImageShare ? null : window.open("about:blank", "_blank");

    try {
      const blob = await createWatermarkedPostImage({
        postId: post.id,
        postType: post.post_type,
        content: post.content,
        resolvedImageUrl: resolvedPostImage,
        bgStyle: post.bg_style,
        authorName: post.author.display_name,
      });
      const file = new File([blob], filename, { type: "image/png" });

      if (supportsNativeImageShare) {
        await navigator.share({ title: "Hello App", text: shareText, files: [file] });
        toast.success("Watermarked image shared!");
        return;
      }

      downloadImageBlob(blob, filename);
      const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
      if (fallbackWindow) {
        fallbackWindow.opener = null;
        fallbackWindow.location.href = whatsappUrl;
      } else {
        window.open(whatsappUrl, "_blank", "noopener,noreferrer");
      }
      toast.success(
        "Watermarked image saved. Attach it in WhatsApp to share it with the app link.",
      );
    } catch (error) {
      fallbackWindow?.close();
      if (error instanceof DOMException && error.name === "AbortError") return;
      toast.error("Could not prepare this post for WhatsApp.");
    } finally {
      setSharingWhatsApp(false);
    }
  };

  const handleNativeShare = async () => {
    const url = `${window.location.origin}/u/${post.author.username}`;
    const text = post.content || `Check out ${post.author.display_name}'s post on Hello App!`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "Hello App", text, url });
        return;
      } catch {
        return;
      }
    }
    await navigator.clipboard.writeText(`${text}\n${url}`);
    toast.success("Post link copied!");
  };

  return (
    <article className="bg-card shadow-feed-card rounded-2xl border border-border/80 overflow-hidden">
      <div className="flex items-center justify-between px-3.5 py-3">
        <Link
          to="/u/$username"
          params={{ username: post.author.username }}
          className="flex items-center gap-2.5 min-w-0"
        >
          <MediaImage
            src={post.author.avatar_url}
            alt={post.author.display_name}
            fallbackText={post.author.display_name}
            className="h-10 w-10 rounded-full object-cover ring-2 ring-primary/20 shrink-0"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <span className="font-display font-bold text-sm text-foreground truncate">
                {post.author.display_name}
              </span>
              {post.author.is_private && (
                <Lock
                  className="h-3.5 w-3.5 text-muted-foreground shrink-0"
                  aria-label="Private account"
                />
              )}
            </div>
            <p className="text-xs text-muted-foreground truncate">
              @{post.author.username} ·{" "}
              {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
            </p>
          </div>
        </Link>
        <span className="shrink-0 rounded-full bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-primary">
          {post.category}
        </span>
      </div>

      {post.post_type === "status" ? (
        <div
          className={`mx-3 mb-2 min-h-[220px] rounded-2xl px-6 py-8 flex items-center justify-center text-center whitespace-pre-line font-display text-lg font-bold leading-relaxed ${statusTheme.className}`}
        >
          {post.content}
        </div>
      ) : (
        <>
          {post.content && (
            <p className="px-3.5 pb-2.5 text-[15px] leading-relaxed text-foreground whitespace-pre-line">
              {post.content}
            </p>
          )}
          {post.image_url && (
            <div className="bg-muted">
              <MediaImage
                src={post.image_url}
                alt={post.content || `${post.author.display_name}'s photo`}
                className="w-full max-h-[420px] object-cover"
              />
            </div>
          )}
        </>
      )}

      <div className="flex flex-wrap items-center justify-end gap-1 px-2 border-t border-border/60">
        <ReportPostButton postId={post.id} />
        <BlockUserButton targetId={post.author_id} name={post.author.display_name} />
      </div>

      <div className="flex items-center justify-between gap-1 px-2 py-2 border-t border-border/60">
        <button
          type="button"
          onClick={() => onLike(post)}
          className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-transform active:scale-95 ${
            post.likedByMe ? "text-heart bg-heart/10" : "text-muted-foreground hover:bg-muted"
          }`}
        >
          <Heart className={`h-4 w-4 ${post.likedByMe ? "fill-current" : ""}`} />
          <span>{formatCompactCount(post.likesCount)}</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenComments(post)}
          className="flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-muted active:scale-95"
        >
          <MessageCircle className="h-4 w-4" />
          <span>{formatCompactCount(post.commentsCount)}</span>
        </button>

        <button
          type="button"
          disabled={downloading}
          onClick={handleDownload}
          className="flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-muted active:scale-95 disabled:opacity-50"
          aria-label="Download post"
        >
          <Download className="h-4 w-4" />
          <span className="hidden xs:inline">Save</span>
        </button>

        <button
          type="button"
          disabled={sharingWhatsApp}
          onClick={handleWhatsAppShare}
          className="flex items-center gap-1.5 rounded-full bg-whatsapp px-3 py-1.5 text-xs font-bold text-whatsapp-foreground transition-transform active:scale-95 disabled:opacity-50"
          aria-label="Share on WhatsApp"
        >
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
            <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.78 14.01c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.14.1-1.84-.12-.43-.14-.98-.32-1.69-.63-2.97-1.28-4.91-4.29-5.06-4.49-.15-.2-1.21-1.61-1.21-3.07s.77-2.18 1.04-2.48c.27-.3.59-.37.79-.37h.57c.18 0 .43-.07.67.51.24.59.84 2.05.91 2.2.07.15.12.33.02.53-.1.2-.15.32-.3.5-.15.17-.31.39-.45.52-.15.15-.3.31-.13.61.17.3.77 1.27 1.65 2.06 1.14 1.01 2.1 1.33 2.4 1.48.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.73.82 2.03.97.3.15.5.22.57.35.08.12.08.72-.16 1.4z" />
          </svg>
          <span>WhatsApp</span>
        </button>

        <button
          type="button"
          onClick={handleNativeShare}
          className="rounded-xl p-1.5 text-muted-foreground hover:bg-muted active:scale-95"
          aria-label="Share post"
        >
          <Share2 className="h-4 w-4" />
        </button>
      </div>
    </article>
  );
}
