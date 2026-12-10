import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Lock, UserCheck, UserPlus } from "lucide-react";
import { toast } from "sonner";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { MediaImage } from "@/components/MediaImage";
import { useAuth } from "@/lib/auth";
import {
  fetchProfileFollowList,
  toggleFollowUser,
  type FollowListItem,
  type FollowListType,
  type ProfileRow,
} from "@/lib/hello-api";

interface FollowListDrawerProps {
  profile: ProfileRow;
  canView: boolean;
  listType: FollowListType | null;
  onClose: () => void;
}

export function FollowListDrawer({ profile, canView, listType, onClose }: FollowListDrawerProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const open = listType !== null;

  const listQuery = useQuery({
    queryKey: ["profile-connections", profile.id, listType, user?.id ?? "anon"],
    queryFn: () => fetchProfileFollowList(profile.id, listType!, user?.id),
    enabled: open && canView,
  });

  const followMutation = useMutation({
    mutationFn: async (item: FollowListItem) => {
      if (!user) throw new Error("Sign in to follow people.");
      await toggleFollowUser(user.id, item.profile.id, item.followStatus);
      return item;
    },
    onSuccess: (item) => {
      queryClient.invalidateQueries({ queryKey: ["profile-connections"] });
      queryClient.invalidateQueries({ queryKey: ["profile-detail"] });
      queryClient.invalidateQueries({ queryKey: ["feed-posts"] });
      if (item.followStatus === "none" && item.profile.is_private) {
        toast.success("Follow request sent!");
      }
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const title = listType === "following" ? "Following" : "Followers";

  return (
    <Drawer open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DrawerContent className="mx-auto flex max-h-[78vh] max-w-[430px] flex-col">
        <DrawerHeader className="border-b border-border pb-3">
          <DrawerTitle className="font-display text-lg">{title}</DrawerTitle>
          <DrawerDescription>
            {canView ? `@${profile.username}` : "This account’s connections are protected"}
          </DrawerDescription>
        </DrawerHeader>

        {!canView ? (
          <div className="flex flex-col items-center px-6 py-10 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-primary">
              <Lock className="h-6 w-6" />
            </div>
            <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
              This account is private. Follow to see their followers and following.
            </p>
          </div>
        ) : listQuery.isLoading ? (
          <div className="space-y-3 p-4" aria-label="Loading accounts">
            {[0, 1, 2].map((item) => (
              <div key={item} className="flex items-center gap-3">
                <div className="h-11 w-11 animate-pulse rounded-full bg-muted" />
                <div className="h-4 flex-1 animate-pulse rounded bg-muted" />
              </div>
            ))}
          </div>
        ) : listQuery.isError ? (
          <p className="p-6 text-center text-sm text-muted-foreground">
            Couldn’t load this list. Please close it and try again.
          </p>
        ) : listQuery.data?.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">
            {listType === "followers" ? "No followers to show yet." : "Not following anyone yet."}
          </p>
        ) : (
          <div className="overflow-y-auto p-3">
            {listQuery.data?.map((item) => (
              <div
                key={item.profile.id}
                className="flex items-center justify-between gap-3 rounded-xl p-2"
              >
                <Link
                  to="/u/$username"
                  params={{ username: item.profile.username }}
                  onClick={onClose}
                  className="flex min-w-0 flex-1 items-center gap-3"
                >
                  <MediaImage
                    src={item.profile.avatar_url}
                    alt={item.profile.display_name}
                    fallbackText={item.profile.display_name}
                    className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-primary/15"
                  />
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 font-display text-sm font-bold text-foreground">
                      <span className="truncate">{item.profile.display_name}</span>
                      {item.profile.is_private && (
                        <Lock className="h-3 w-3 shrink-0 text-primary" />
                      )}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      @{item.profile.username}
                    </span>
                  </span>
                </Link>

                {user?.id !== item.profile.id && (
                  <Button
                    type="button"
                    size="sm"
                    variant={item.followStatus === "none" ? "default" : "outline"}
                    disabled={followMutation.isPending}
                    onClick={() => followMutation.mutate(item)}
                    className={`h-8 shrink-0 rounded-full px-3 text-xs font-display font-bold ${
                      item.followStatus === "none"
                        ? "bg-hello-gradient text-primary-foreground"
                        : ""
                    }`}
                  >
                    {item.followStatus === "accepted" ? (
                      <>
                        <UserCheck className="mr-1 h-3.5 w-3.5" /> Following
                      </>
                    ) : item.followStatus === "pending" ? (
                      "Requested"
                    ) : (
                      <>
                        <UserPlus className="mr-1 h-3.5 w-3.5" /> Follow
                      </>
                    )}
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </DrawerContent>
    </Drawer>
  );
}
