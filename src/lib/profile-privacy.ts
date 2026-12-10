export type FollowStatus = "none" | "pending" | "accepted";

export function canViewProfileContent(
  isPrivate: boolean,
  isOwnProfile: boolean,
  followStatus: FollowStatus,
): boolean {
  return !isPrivate || isOwnProfile || followStatus === "accepted";
}
