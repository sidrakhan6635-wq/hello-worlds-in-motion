import { describe, expect, it } from "vitest";
import { canViewProfileContent } from "@/lib/profile-privacy";

describe("profile posts and connection list privacy", () => {
  it("allows anyone to view a public account", () => {
    expect(canViewProfileContent(false, false, "none")).toBe(true);
  });

  it("allows the owner to view their private account", () => {
    expect(canViewProfileContent(true, true, "none")).toBe(true);
  });

  it("allows an approved follower to view a private account", () => {
    expect(canViewProfileContent(true, false, "accepted")).toBe(true);
  });

  it("blocks non-followers and pending followers from a private account", () => {
    expect(canViewProfileContent(true, false, "none")).toBe(false);
    expect(canViewProfileContent(true, false, "pending")).toBe(false);
  });
});
