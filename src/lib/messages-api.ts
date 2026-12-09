import { supabase } from "@/integrations/supabase/client";
import type { MessageRow, ProfileRow } from "./hello-api";
import {
  bucketConversation,
  isVisibleAfterInboxDelete,
  type ConversationBucket,
  type RequestDecision,
} from "./message-requests";

export interface ConversationPreview {
  peer: ProfileRow;
  lastMessage: MessageRow | null;
  unreadCount: number;
  bucket: ConversationBucket;
}

export async function fetchConversations(userId: string): Promise<ConversationPreview[]> {
  const [messagesRes, profilesRes, followsRes, decisionsRes, deletionsRes] = await Promise.all([
    supabase
      .from("messages")
      .select("*")
      .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
      .order("created_at", { ascending: false })
      .limit(200),
    supabase
      .from("profiles")
      .select("*")
      .neq("id", userId)
      .order("followers_base_count", { ascending: false })
      .limit(20),
    supabase
      .from("follows")
      .select("following_id")
      .eq("follower_id", userId)
      .eq("status", "accepted"),
    supabase.from("message_request_decisions").select("peer_id,status").eq("user_id", userId),
    supabase.from("conversation_deletions").select("peer_id,deleted_at").eq("user_id", userId),
  ]);
  const deletions = new Map((deletionsRes.data ?? []).map((d) => [d.peer_id, d.deleted_at]));
  const followed = new Set((followsRes.data ?? []).map((f) => f.following_id));
  const decisions = new Map(
    (decisionsRes.data ?? []).map((d) => [d.peer_id, d.status as RequestDecision]),
  );
  const incoming = new Set<string>();
  const outgoing = new Set<string>();

  if (messagesRes.error) throw messagesRes.error;
  if (profilesRes.error) throw profilesRes.error;

  const allMsgs = (messagesRes.data ?? []).filter((m) => {
    const peerId = m.sender_id === userId ? m.receiver_id : m.sender_id;
    return isVisibleAfterInboxDelete(m.created_at, deletions.get(peerId));
  });
  const peerLatest = new Map<string, MessageRow>();
  const unreadMap = new Map<string, number>();

  for (const m of allMsgs) {
    const peerId = m.sender_id === userId ? m.receiver_id : m.sender_id;
    if (!peerLatest.has(peerId)) peerLatest.set(peerId, m);
    if (m.sender_id === userId) outgoing.add(peerId);
    else incoming.add(peerId);
    if (m.receiver_id === userId && !m.is_read) {
      unreadMap.set(peerId, (unreadMap.get(peerId) ?? 0) + 1);
    }
  }

  const profileMap = new Map((profilesRes.data ?? []).map((p) => [p.id, p]));
  const missingIds = Array.from(peerLatest.keys()).filter((id) => !profileMap.has(id));
  if (missingIds.length > 0) {
    const { data: extra } = await supabase.from("profiles").select("*").in("id", missingIds);
    for (const p of extra ?? []) profileMap.set(p.id, p);
  }

  const items: ConversationPreview[] = Array.from(profileMap.values())
    .filter((peer) => peerLatest.has(peer.id) || !deletions.has(peer.id))
    .map((peer) => ({
    peer,
    lastMessage: peerLatest.get(peer.id) ?? null,
    unreadCount: unreadMap.get(peer.id) ?? 0,
    bucket: bucketConversation({
      hasIncoming: incoming.has(peer.id),
      hasOutgoing: outgoing.has(peer.id),
      iFollowPeer: followed.has(peer.id),
      decision: decisions.get(peer.id) ?? null,
    }),
  }));

  items.sort((a, b) => {
    if (a.lastMessage && !b.lastMessage) return -1;
    if (!a.lastMessage && b.lastMessage) return 1;
    if (a.lastMessage && b.lastMessage) {
      return b.lastMessage.created_at.localeCompare(a.lastMessage.created_at);
    }
    return b.peer.followers_base_count - a.peer.followers_base_count;
  });

  return items;
}

export async function fetchDirectMessages(userId: string, peerId: string): Promise<MessageRow[]> {
  const [{ data, error }, { data: deletion }] = await Promise.all([
    supabase
      .from("messages")
    .select("*")
    .or(
      `and(sender_id.eq.${userId},receiver_id.eq.${peerId}),and(sender_id.eq.${peerId},receiver_id.eq.${userId})`,
    )
      .order("created_at", { ascending: true })
      .limit(100),
    supabase
      .from("conversation_deletions")
      .select("deleted_at")
      .eq("user_id", userId)
      .eq("peer_id", peerId)
      .maybeSingle(),
  ]);
  if (error) throw error;
  return (data ?? []).filter((m) => isVisibleAfterInboxDelete(m.created_at, deletion?.deleted_at));
}

/** Removes the chat from my inbox only; the other person keeps their copy. */
export async function deleteConversationFromInbox(userId: string, peerId: string) {
  const { error } = await supabase
    .from("conversation_deletions")
    .upsert(
      { user_id: userId, peer_id: peerId, deleted_at: new Date().toISOString() },
      { onConflict: "user_id,peer_id" },
    );
  if (error) throw error;
}

/** Permanently deletes a message I sent (the database only allows the sender). */
export async function deleteSentMessage(userId: string, messageId: string) {
  const { data, error } = await supabase
    .from("messages")
    .delete()
    .eq("id", messageId)
    .eq("sender_id", userId)
    .select("id");
  if (error) throw error;
  if (!data || data.length === 0) throw new Error("You can only delete messages you sent.");
}

export async function sendDirectMessage(
  senderId: string,
  receiverId: string,
  content: string,
  imageUrl?: string | null,
) {
  const trimmed = content.trim();
  if (!trimmed && !imageUrl) throw new Error("Type a message or pick a photo.");
  const { error } = await supabase.from("messages").insert({
    sender_id: senderId,
    receiver_id: receiverId,
    content: trimmed,
    image_url: imageUrl ?? null,
  });
  if (error) throw error;
}

export async function markThreadRead(userId: string, peerId: string) {
  await supabase
    .from("messages")
    .update({ is_read: true })
    .eq("sender_id", peerId)
    .eq("receiver_id", userId)
    .eq("is_read", false);
}
export async function decideMessageRequest(
  userId: string,
  peerId: string,
  status: RequestDecision,
) {
  const { error } = await supabase
    .from("message_request_decisions")
    .upsert({ user_id: userId, peer_id: peerId, status }, { onConflict: "user_id,peer_id" });
  if (error) throw error;
}
