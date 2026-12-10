import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import type { FeedTab, PostCategory } from "./sample-assets";
import { canViewProfileContent, type FollowStatus } from "./profile-privacy";

export type ProfileRow = Tables<"profiles">;
export type PostRow = Tables<"posts">;
export type CommentRow = Tables<"post_comments">;
export type MessageRow = Tables<"messages">;

export interface FeedPost extends PostRow {
  author: ProfileRow;
  likesCount: number;
  commentsCount: number;
  likedByMe: boolean;
}

export interface CommentWithAuthor extends CommentRow {
  author: ProfileRow;
}

export interface FollowRequestItem {
  id: string;
  follower_id: string;
  created_at: string;
  follower: ProfileRow;
}

export interface ProfileDetail {
  profile: ProfileRow;
  followersCount: number;
  followingCount: number;
  followStatus: FollowStatus;
  canViewPosts: boolean;
  posts: FeedPost[];
  pendingRequests: FollowRequestItem[];
}

export async function enrichPosts(rows: PostRow[], viewerId?: string | null): Promise<FeedPost[]> {
  if (rows.length === 0) return [];
  const postIds = rows.map((p) => p.id);
  const authorIds = Array.from(new Set(rows.map((p) => p.author_id)));

  const [authorsRes, likesRes, commentsRes] = await Promise.all([
    supabase.from("profiles").select("*").in("id", authorIds),
    supabase.from("post_likes").select("post_id, user_id").in("post_id", postIds),
    supabase.from("post_comments").select("post_id").in("post_id", postIds),
  ]);

  const authorMap = new Map<string, ProfileRow>();
  for (const a of authorsRes.data ?? []) authorMap.set(a.id, a);

  const likeCounts = new Map<string, number>();
  const myLikes = new Set<string>();
  for (const l of likesRes.data ?? []) {
    likeCounts.set(l.post_id, (likeCounts.get(l.post_id) ?? 0) + 1);
    if (viewerId && l.user_id === viewerId) myLikes.add(l.post_id);
  }

  const commentCounts = new Map<string, number>();
  for (const c of commentsRes.data ?? []) {
    commentCounts.set(c.post_id, (commentCounts.get(c.post_id) ?? 0) + 1);
  }

  return rows
    .map((row) => {
      const author = authorMap.get(row.author_id);
      if (!author) return null;
      return {
        ...row,
        author,
        likesCount: row.likes_base_count + (likeCounts.get(row.id) ?? 0),
        commentsCount: commentCounts.get(row.id) ?? 0,
        likedByMe: myLikes.has(row.id),
      };
    })
    .filter((item): item is FeedPost => item !== null);
}

export async function fetchFeedPosts(tab: FeedTab, viewerId?: string | null): Promise<FeedPost[]> {
  let query = supabase
    .from("posts")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(40);
  if (tab !== "For You") {
    query = query.eq("category", tab);
  }
  const { data, error } = await query;
  if (error) throw error;
  return enrichPosts(data ?? [], viewerId);
}

export async function togglePostLike(postId: string, userId: string, currentlyLiked: boolean) {
  if (currentlyLiked) {
    const { error } = await supabase
      .from("post_likes")
      .delete()
      .eq("post_id", postId)
      .eq("user_id", userId);
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from("post_likes")
      .insert({ post_id: postId, user_id: userId });
    if (error && error.code !== "23505") throw error;
  }
}

export async function fetchPostComments(postId: string): Promise<CommentWithAuthor[]> {
  const { data, error } = await supabase
    .from("post_comments")
    .select("*")
    .eq("post_id", postId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  const rows = data ?? [];
  if (rows.length === 0) return [];
  const authorIds = Array.from(new Set(rows.map((r) => r.author_id)));
  const { data: authors } = await supabase.from("profiles").select("*").in("id", authorIds);
  const map = new Map((authors ?? []).map((a) => [a.id, a]));
  return rows
    .map((r) => {
      const author = map.get(r.author_id);
      return author ? { ...r, author } : null;
    })
    .filter((x): x is CommentWithAuthor => x !== null);
}

export async function addPostComment(postId: string, authorId: string, content: string) {
  const trimmed = content.trim();
  if (!trimmed) throw new Error("Comment cannot be empty.");
  const { error } = await supabase
    .from("post_comments")
    .insert({ post_id: postId, author_id: authorId, content: trimmed });
  if (error) throw error;
}

export async function createPost(input: {
  authorId: string;
  postType: "photo" | "status" | "text";
  category: PostCategory;
  content: string;
  imageUrl?: string | null;
  bgStyle?: string | null;
}) {
  const { error } = await supabase.from("posts").insert({
    author_id: input.authorId,
    post_type: input.postType,
    category: input.category,
    content: input.content.trim(),
    image_url: input.imageUrl ?? null,
    bg_style: input.bgStyle ?? null,
  });
  if (error) throw error;
}

export async function fetchProfileDetail(
  lookup: { id?: string; username?: string },
  viewerId?: string | null,
): Promise<ProfileDetail | null> {
  let q = supabase.from("profiles").select("*");
  if (lookup.id) q = q.eq("id", lookup.id);
  else if (lookup.username) q = q.eq("username", lookup.username);
  else return null;

  const { data: profile, error } = await q.maybeSingle();
  if (error) throw error;
  if (!profile) return null;

  const isOwn = Boolean(viewerId && viewerId === profile.id);

  const [followersRes, followingRes, relationRes, postsRes, pendingRes] = await Promise.all([
    supabase
      .from("follows")
      .select("id", { count: "exact", head: true })
      .eq("following_id", profile.id)
      .eq("status", "accepted"),
    supabase
      .from("follows")
      .select("id", { count: "exact", head: true })
      .eq("follower_id", profile.id)
      .eq("status", "accepted"),
    viewerId && !isOwn
      ? supabase
          .from("follows")
          .select("status")
          .eq("follower_id", viewerId)
          .eq("following_id", profile.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from("posts")
      .select("*")
      .eq("author_id", profile.id)
      .order("created_at", { ascending: false }),
    isOwn
      ? supabase
          .from("follows")
          .select("id, follower_id, created_at")
          .eq("following_id", profile.id)
          .eq("status", "pending")
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] as { id: string; follower_id: string; created_at: string }[] }),
  ]);

  const followStatus =
    relationRes.data?.status === "accepted"
      ? "accepted"
      : relationRes.data?.status === "pending"
        ? "pending"
        : "none";

  const canViewPosts = canViewProfileContent(profile.is_private, isOwn, followStatus);
  const posts = canViewPosts ? await enrichPosts(postsRes.data ?? [], viewerId) : [];

  let pendingRequests: FollowRequestItem[] = [];
  const pendingRows = pendingRes.data ?? [];
  if (isOwn && pendingRows.length > 0) {
    const ids = pendingRows.map((r) => r.follower_id);
    const { data: reqProfiles } = await supabase.from("profiles").select("*").in("id", ids);
    const map = new Map((reqProfiles ?? []).map((p) => [p.id, p]));
    pendingRequests = pendingRows
      .map((r) => {
        const follower = map.get(r.follower_id);
        return follower ? { ...r, follower } : null;
      })
      .filter((x): x is FollowRequestItem => x !== null);
  }

  return {
    profile,
    followersCount: profile.followers_base_count + (followersRes.count ?? 0),
    followingCount: profile.following_base_count + (followingRes.count ?? 0),
    followStatus,
    canViewPosts,
    posts,
    pendingRequests,
  };
}

export type FollowListType = "followers" | "following";

export interface FollowListItem {
  profile: ProfileRow;
  followStatus: FollowStatus;
}

export async function fetchProfileFollowList(
  profileId: string,
  listType: FollowListType,
  viewerId?: string | null,
): Promise<FollowListItem[]> {
  const isFollowers = listType === "followers";
  const { data: rows, error } = await supabase
    .from("follows")
    .select("follower_id, following_id")
    .eq(isFollowers ? "following_id" : "follower_id", profileId)
    .eq("status", "accepted")
    .order("created_at", { ascending: false });

  if (error) throw error;

  const profileIds = (rows ?? []).map((row) => (isFollowers ? row.follower_id : row.following_id));
  if (profileIds.length === 0) return [];

  const { data: profiles, error: profilesError } = await supabase
    .from("profiles")
    .select("*")
    .in("id", profileIds);
  if (profilesError) throw profilesError;

  let viewerRelations: { following_id: string; status: string }[] = [];
  if (viewerId) {
    const { data, error: relationsError } = await supabase
      .from("follows")
      .select("following_id, status")
      .eq("follower_id", viewerId)
      .in("following_id", profileIds);
    if (relationsError) throw relationsError;
    viewerRelations = data ?? [];
  }

  const profileMap = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
  const statusMap = new Map(
    viewerRelations.map((relation) => [relation.following_id, relation.status]),
  );

  return profileIds
    .map((id) => {
      const profile = profileMap.get(id);
      if (!profile) return null;
      const status = statusMap.get(id);
      return {
        profile,
        followStatus: status === "accepted" || status === "pending" ? status : "none",
      };
    })
    .filter((item): item is FollowListItem => item !== null);
}

export async function toggleFollowUser(
  followerId: string,
  targetId: string,
  currentStatus: FollowStatus,
) {
  if (currentStatus === "none") {
    const { error } = await supabase
      .from("follows")
      .insert({ follower_id: followerId, following_id: targetId });
    if (error && error.code !== "23505") throw error;
  } else {
    const { error } = await supabase
      .from("follows")
      .delete()
      .eq("follower_id", followerId)
      .eq("following_id", targetId);
    if (error) throw error;
  }
}

export async function respondFollowRequest(followId: string, approve: boolean) {
  if (approve) {
    const { error } = await supabase
      .from("follows")
      .update({ status: "accepted" })
      .eq("id", followId);
    if (error) throw error;
  } else {
    const { error } = await supabase.from("follows").delete().eq("id", followId);
    if (error) throw error;
  }
}

export async function updateMyProfile(
  userId: string,
  patch: {
    display_name?: string;
    username?: string;
    bio?: string;
    avatar_url?: string | null;
    cover_url?: string | null;
    is_private?: boolean;
  },
) {
  const { error } = await supabase
    .from("profiles")
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("id", userId);
  if (error) throw error;
}

export async function searchExplore(queryText: string, viewerId?: string | null) {
  const q = queryText.trim();
  const [profilesRes, postsRes] = await Promise.all([
    q
      ? supabase
          .from("profiles")
          .select("*")
          .or(`display_name.ilike.%${q}%,username.ilike.%${q}%,bio.ilike.%${q}%`)
          .limit(20)
      : supabase
          .from("profiles")
          .select("*")
          .order("followers_base_count", { ascending: false })
          .limit(12),
    q
      ? supabase
          .from("posts")
          .select("*")
          .or(`content.ilike.%${q}%,category.ilike.%${q}%`)
          .order("likes_base_count", { ascending: false })
          .limit(20)
      : supabase
          .from("posts")
          .select("*")
          .order("likes_base_count", { ascending: false })
          .limit(12),
  ]);

  if (profilesRes.error) throw profilesRes.error;
  if (postsRes.error) throw postsRes.error;

  const posts = await enrichPosts(postsRes.data ?? [], viewerId);
  return { profiles: profilesRes.data ?? [], posts };
}
