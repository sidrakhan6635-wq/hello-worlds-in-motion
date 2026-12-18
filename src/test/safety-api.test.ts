import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ getUser: vi.fn(), insert: vi.fn(), from: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: { getUser: mocks.getUser }, from: mocks.from },
}));
import { reportPost, reportUser, setUserBlocked } from "@/lib/safety-api";
const viewer = "11111111-1111-4111-8111-111111111111";
const target = "22222222-2222-4222-8222-222222222222";
beforeEach(() => {
  vi.clearAllMocks();
  mocks.getUser.mockResolvedValue({ data: { user: { id: viewer } }, error: null });
  mocks.from.mockReturnValue({ insert: mocks.insert });
  mocks.insert.mockResolvedValue({ error: null });
});
describe("Persisted safety actions", () => {
  it("requires a signed-in user to submit a post report", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null });
    await expect(reportPost({ postId: target, reason: "Spam", details: "" })).rejects.toThrow(
      "Sign in to report posts.",
    );
    expect(mocks.insert).not.toHaveBeenCalled();
  });
  it("stores a report under the verified reporter's identity", async () => {
    await reportPost({ postId: target, reason: "Harassment", details: "Unwanted contact" });
    expect(mocks.from).toHaveBeenCalledWith("post_reports");
    expect(mocks.insert).toHaveBeenCalledWith({
      reporter_id: viewer,
      post_id: target,
      reason: "Harassment",
      details: "Unwanted contact",
    });
  });
  it("stores a user report under the verified reporter's identity", async () => {
    await reportUser({ reportedId: target, reason: "Spam", details: "Repeated spam" });
    expect(mocks.from).toHaveBeenCalledWith("user_reports");
    expect(mocks.insert).toHaveBeenCalledWith({
      reporter_id: viewer,
      reported_id: target,
      reason: "Spam",
      details: "Repeated spam",
    });
  });
  it("does not write a self-report", async () => {
    await expect(reportUser({ reportedId: viewer, reason: "Spam", details: "" })).rejects.toThrow(
      "You cannot report yourself.",
    );
    expect(mocks.insert).not.toHaveBeenCalled();
  });
  it("persists a block under the signed-in blocker and chosen target", async () => {
    await setUserBlocked(target, true);
    expect(mocks.from).toHaveBeenCalledWith("user_blocks");
    expect(mocks.insert).toHaveBeenCalledWith({ blocker_id: viewer, blocked_id: target });
  });
  it("does not write a self-block", async () => {
    await expect(setUserBlocked(viewer, true)).rejects.toThrow("You cannot block yourself.");
    expect(mocks.insert).not.toHaveBeenCalled();
  });
});
