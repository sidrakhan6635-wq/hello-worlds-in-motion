import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Ban,
  Check,
  Flag,
  Lock,
  MessageCircle,
  MoreVertical,
  Pencil,
  Share2,
  UserCheck,
  UserMinus,
  UserPlus,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  respondFollowRequest,
  toggleFollowUser,
  togglePostLike,
  type FeedPost,
  type FollowListType,
  type ProfileDetail,
} from "@/lib/hello-api";
import { formatCompactCount, getStatusTheme } from "@/lib/sample-assets";
import { useAuth } from "@/lib/auth";
import { MediaImage } from "./MediaImage";
import { EditProfileDrawer } from "./EditProfileDrawer";
import { CommentDrawer } from "./CommentDrawer";
import { PostCard } from "./PostCard";
import { BlockUserDialog } from "./BlockUserButton";
import { ReportUserDialog } from "./ReportUserButton";
import { AccountSafetySettings } from "./AccountSafetySettings";
import { LegalLinks } from "./LegalLinks";
import { FollowListDrawer } from "./FollowListDrawer";
import { shareProfileLink } from "@/lib/share-profile";

interface ProfileViewProps {
  detail: ProfileDetail;
  isOwnProfile: boolean;
}

export function ProfileView({ detail, isOwnProfile }: ProfileViewProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [editOpen, setEditOpen] = useState(false);
  const [selectedPost, setSelectedPost] = useState<FeedPost | null>(null);
  const [commentPost, setCommentPost] = useState<FeedPost | null>(null);
  const [followList, setFollowList] = useState<FollowListType | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [blockOpen, setBlockOpen] = useState(false);
  const [sharingProfile, setSharingProfile] = useState(false);

  const followMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Sign in to follow people.");
      await toggleFollowUser(user.id, detail.profile.id, detail.followStatus);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile-detail"] });
      queryClient.invalidateQueries({ queryKey: ["profile-connections"] });
      queryClient.invalidateQueries({ queryKey: ["feed-posts"] });
      if (detail.followStatus === "none" && detail.profile.is_private) {
        toast.success("Follow request sent!");
      }
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const requestMutation = useMutation({
    mutationFn: ({ id, approve }: { id: string; approve: boolean }) =>
      respondFollowRequest(id, approve),
    onSuccess: (_, vars) => {
      toast.success(vars.approve ? "Follow request approved!" : "Request declined.");
      queryClient.invalidateQueries({ queryKey: ["profile-detail"] });
      queryClient.invalidateQueries({ queryKey: ["profile-connections"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const likeMutation = useMutation({
    mutationFn: async (post: FeedPost) => {
      if (!user) throw new Error("Sign in to like posts.");
      await togglePostLike(post.id, user.id, post.likedByMe);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile-detail"] });
      queryClient.invalidateQueries({ queryKey: ["feed-posts"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const { profile } = detail;

  const handleShareProfile = async () => {
    setSharingProfile(true);
    try {
      const result = await shareProfileLink(profile);
      if (result === "shared") toast.success("Profile shared!");
      if (result === "copied") toast.success("Profile link copied!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not share this profile.");
    } finally {
      setSharingProfile(false);
    }
  };

  const openReportDialog = () => {
    if (!user) {
      toast.error("Sign in to report users.");
      return;
    }
    setReportOpen(true);
  };

  const openBlockDialog = () => {
    if (!user) {
      toast.error("Sign in to block users.");
      return;
    }
    setBlockOpen(true);
  };

  return (
    <div className="pb-6">
      <div className="relative">
        <div className="h-40 w-full bg-hello-gradient overflow-hidden">
          {profile.cover_url && (
            <MediaImage
              src={profile.cover_url}
              alt={`${profile.display_name} cover`}
              loading="eager"
              className="h-full w-full object-cover"
            />
          )}
        </div>

        <div className="px-4">
          <div className="-mt-12 flex items-end justify-between gap-2">
            <MediaImage
              src={profile.avatar_url}
              alt={profile.display_name}
              fallbackText={profile.display_name}
              loading="eager"
              className="h-24 w-24 rounded-full object-cover ring-4 ring-background bg-card shrink-0"
            />

            <div className="flex min-w-0 flex-wrap items-center justify-end gap-1.5 pb-1">
              {isOwnProfile ? (
                <>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setEditOpen(true)}
                    className="shrink-0 rounded-full px-2.5 font-display font-semibold"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit Profile
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={sharingProfile}
                    onClick={handleShareProfile}
                    className="shrink-0 rounded-full px-2.5 font-display font-semibold"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    {sharingProfile ? "Sharing..." : "Share Profile"}
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    type="button"
                    size="sm"
                    disabled={followMutation.isPending}
                    onClick={() => followMutation.mutate()}
                    className={`rounded-full font-display font-bold ${
                      detail.followStatus === "none"
                        ? "bg-hello-gradient text-primary-foreground shadow-fab"
                        : "bg-secondary text-secondary-foreground"
                    }`}
                  >
                    {detail.followStatus === "accepted" ? (
                      <>
                        <UserCheck className="h-3.5 w-3.5 mr-1" /> Following
                      </>
                    ) : detail.followStatus === "pending" ? (
                      "Requested"
                    ) : (
                      <>
                        <UserPlus className="h-3.5 w-3.5 mr-1" /> Follow
                      </>
                    )}
                  </Button>
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="shrink-0 rounded-full px-2.5 font-display font-semibold"
                  >
                    <Link to="/messages" search={{ to: profile.id }}>
                      <MessageCircle className="h-3.5 w-3.5" /> Chat
                    </Link>
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        className="h-8 w-8 shrink-0 rounded-full"
                        aria-label="Profile actions"
                      >
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      {detail.followStatus === "accepted" && (
                        <DropdownMenuItem
                          disabled={followMutation.isPending}
                          onSelect={() => followMutation.mutate()}
                        >
                          <UserMinus /> Unfollow
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem
                        disabled={sharingProfile}
                        onSelect={() => void handleShareProfile()}
                      >
                        <Share2 /> Share Profile
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={openReportDialog}>
                        <Flag /> Report User
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                        onSelect={openBlockDialog}
                      >
                        <Ban /> Block User
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </>
              )}
            </div>
          </div>

          <div className="mt-3">
            <div className="flex items-center gap-1.5">
              <h1 className="font-display text-xl font-extrabold text-foreground">
                {profile.display_name}
              </h1>
              {profile.is_private && (
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-bold text-primary">
                  <Lock className="h-3 w-3" /> Private
                </span>
              )}
            </div>
            <p className="text-sm text-muted-foreground">@{profile.username}</p>
            {profile.bio && (
              <p className="mt-2 text-sm leading-relaxed text-foreground">{profile.bio}</p>
            )}
          </div>

          <div className="mt-4 grid grid-cols-3 divide-x divide-border rounded-2xl border border-border bg-card py-3 text-center">
            <div>
              <p className="font-display text-base font-extrabold text-foreground">
                {formatCompactCount(detail.posts.length)}
              </p>
              <p className="text-xs text-muted-foreground">Posts</p>
            </div>
            <button
              type="button"
              onClick={() => setFollowList("followers")}
              className="py-1 transition-colors hover:bg-brand-soft/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="View followers"
            >
              <p className="font-display text-base font-extrabold text-foreground">
                {formatCompactCount(detail.followersCount)}
              </p>
              <p className="text-xs text-muted-foreground">Followers</p>
            </button>
            <button
              type="button"
              onClick={() => setFollowList("following")}
              className="py-1 transition-colors hover:bg-brand-soft/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="View following"
            >
              <p className="font-display text-base font-extrabold text-foreground">
                {formatCompactCount(detail.followingCount)}
              </p>
              <p className="text-xs text-muted-foreground">Following</p>
            </button>
          </div>
        </div>
      </div>

      {isOwnProfile && detail.pendingRequests.length > 0 && (
        <section className="mx-4 mt-4 rounded-2xl border border-primary/25 bg-brand-soft/60 p-3.5 space-y-2.5">
          <h2 className="font-display text-sm font-bold text-foreground">
            Follow Requests ({detail.pendingRequests.length})
          </h2>
          {detail.pendingRequests.map((req) => (
            <div
              key={req.id}
              className="flex items-center justify-between gap-2 bg-card rounded-xl p-2.5"
            >
              <Link
                to="/u/$username"
                params={{ username: req.follower.username }}
                className="flex items-center gap-2 min-w-0"
              >
                <MediaImage
                  src={req.follower.avatar_url}
                  alt={req.follower.display_name}
                  fallbackText={req.follower.display_name}
                  className="h-9 w-9 rounded-full object-cover shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate">{req.follower.display_name}</p>
                  <p className="text-xs text-muted-foreground truncate">@{req.follower.username}</p>
                </div>
              </Link>
              <div className="flex items-center gap-1.5 shrink-0">
                <Button
                  type="button"
                  size="icon"
                  className="h-8 w-8 rounded-full bg-hello-gradient text-primary-foreground"
                  onClick={() => requestMutation.mutate({ id: req.id, approve: true })}
                  aria-label="Approve request"
                >
                  <Check className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  className="h-8 w-8 rounded-full"
                  onClick={() => requestMutation.mutate({ id: req.id, approve: false })}
                  aria-label="Decline request"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </section>
      )}

      <section className="px-4 mt-5">
        <h2 className="font-display text-sm font-bold text-muted-foreground uppercase tracking-wide mb-3">
          Posts
        </h2>

        {!detail.canViewPosts ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center space-y-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-primary">
              <Lock className="h-6 w-6" />
            </div>
            <h3 className="font-display text-base font-bold text-foreground">
              This Account is Private
            </h3>
            <p className="text-xs text-muted-foreground">
              Follow @{profile.username} to request access to their photos and shayari.
            </p>
          </div>
        ) : detail.posts.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            No posts shared yet.
          </div>
        ) : selectedPost ? (
          <div className="space-y-3">
            <Button type="button" size="sm" variant="ghost" onClick={() => setSelectedPost(null)}>
              ← Back to grid
            </Button>
            <PostCard
              post={detail.posts.find((p) => p.id === selectedPost.id) ?? selectedPost}
              onLike={(p) => likeMutation.mutate(p)}
              onOpenComments={(p) => setCommentPost(p)}
            />
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-1.5">
            {detail.posts.map((post) => {
              const theme = getStatusTheme(post.bg_style);
              return (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => setSelectedPost(post)}
                  className="aspect-square rounded-xl overflow-hidden bg-card border border-border/70 text-left relative"
                >
                  {post.image_url ? (
                    <MediaImage
                      src={post.image_url}
                      alt={post.content || "Post photo"}
                      className="h-full w-full object-cover"
                    />
                  ) : post.post_type === "status" ? (
                    <div
                      className={`h-full w-full p-2 flex items-center justify-center text-center text-[11px] font-bold leading-snug line-clamp-4 ${theme.className}`}
                    >
                      {post.content}
                    </div>
                  ) : (
                    <div className="h-full w-full p-2 bg-brand-soft/60 flex items-center justify-center text-center text-[11px] font-medium text-foreground line-clamp-4">
                      {post.content}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {isOwnProfile && (
        <EditProfileDrawer profile={profile} open={editOpen} onOpenChange={setEditOpen} />
      )}
      {isOwnProfile ? <AccountSafetySettings /> : <LegalLinks />}
      <FollowListDrawer
        profile={profile}
        canView={detail.canViewPosts}
        listType={followList}
        onClose={() => setFollowList(null)}
      />
      {!isOwnProfile && (
        <>
          <ReportUserDialog
            targetId={profile.id}
            name={profile.display_name}
            open={reportOpen}
            onOpenChange={setReportOpen}
          />
          <BlockUserDialog
            targetId={profile.id}
            name={profile.display_name}
            open={blockOpen}
            onOpenChange={setBlockOpen}
          />
        </>
      )}
      <CommentDrawer post={commentPost} onClose={() => setCommentPost(null)} />
    </div>
  );
}
