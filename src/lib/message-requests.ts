export type RequestDecision = "accepted" | "declined";

export interface RequestRuleInput {
  /** The other person has sent me at least one message. */
  hasIncoming: boolean;
  /** I have sent this person at least one message. */
  hasOutgoing: boolean;
  /** I follow this person (accepted follow). */
  iFollowPeer: boolean;
  decision: RequestDecision | null;
}

export type ConversationBucket = "chats" | "requests" | "hidden";

/** Messages from people I don't follow are requests until I accept them. */
export function bucketConversation(i: RequestRuleInput): ConversationBucket {
  if (i.decision === "accepted" || i.iFollowPeer || i.hasOutgoing) return "chats";
  if (!i.hasIncoming) return "chats";
  if (i.decision === "declined") return "hidden";
  return "requests";
}

/** A chat deleted from my inbox hides only the messages up to the moment I deleted it. */
export function isVisibleAfterInboxDelete(createdAt: string, deletedAt: string | null | undefined) {
  return !deletedAt || new Date(createdAt).getTime() > new Date(deletedAt).getTime();
}
