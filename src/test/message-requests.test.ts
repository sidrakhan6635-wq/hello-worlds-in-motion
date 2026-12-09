import { describe, expect, it } from "vitest";
import { bucketConversation, isVisibleAfterInboxDelete } from "@/lib/message-requests";

const base = { hasIncoming: true, hasOutgoing: false, iFollowPeer: false, decision: null } as const;

describe("message requests", () => {
  it("messages from someone I don't follow are requests", () => {
    expect(bucketConversation(base)).toBe("requests");
  });
  it("messages from someone I follow are chats", () => {
    expect(bucketConversation({ ...base, iFollowPeer: true })).toBe("chats");
  });
  it("accepting moves the conversation to chats", () => {
    expect(bucketConversation({ ...base, decision: "accepted" })).toBe("chats");
  });
  it("declined requests are hidden", () => {
    expect(bucketConversation({ ...base, decision: "declined" })).toBe("hidden");
  });
  it("deleting a chat hides earlier messages but shows new ones", () => {
    const deleted = "2026-12-09T10:00:00Z";
    expect(isVisibleAfterInboxDelete("2026-12-09T09:59:00Z", deleted)).toBe(false);
    expect(isVisibleAfterInboxDelete("2026-12-09T10:01:00Z", deleted)).toBe(true);
    expect(isVisibleAfterInboxDelete("2026-12-09T09:59:00Z", null)).toBe(true);
  });
});
