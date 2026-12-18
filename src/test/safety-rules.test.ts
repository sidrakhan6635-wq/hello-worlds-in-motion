import { describe, expect, it } from "vitest";
import {
  deleteAccountSchema,
  reportSchema,
  userReportSchema,
  validateBlockTarget,
} from "@/lib/safety-rules";
const userId = "11111111-1111-4111-8111-111111111111";
const otherId = "22222222-2222-4222-8222-222222222222";
describe("Safety rules", () => {
  it("requires explicit DELETE confirmation for account deletion", () => {
    expect(deleteAccountSchema.safeParse({ confirmation: "DELETE" }).success).toBe(true);
    expect(deleteAccountSchema.safeParse({ confirmation: "delete" }).success).toBe(false);
    expect(deleteAccountSchema.safeParse({ confirmation: "" }).success).toBe(false);
  });
  it("rejects blocking yourself and allows blocking another user", () => {
    expect(() => validateBlockTarget(userId, userId)).toThrow("You cannot block yourself.");
    expect(validateBlockTarget(userId, otherId)).toBe(otherId);
  });
  it("accepts valid post reports and rejects missing reasons or invalid targets", () => {
    expect(
      reportSchema.safeParse({ postId: otherId, reason: "Harassment", details: "Unwanted contact" })
        .success,
    ).toBe(true);
    expect(reportSchema.safeParse({ postId: otherId, reason: "", details: "" }).success).toBe(
      false,
    );
    expect(
      reportSchema.safeParse({ postId: "not-a-post", reason: "Spam", details: "" }).success,
    ).toBe(false);
  });
  it("accepts valid user reports and rejects invalid targets", () => {
    expect(
      userReportSchema.safeParse({ reportedId: otherId, reason: "Spam", details: "" }).success,
    ).toBe(true);
    expect(
      userReportSchema.safeParse({ reportedId: "not-a-user", reason: "Spam", details: "" }).success,
    ).toBe(false);
  });
  it("limits report details to 1000 characters", () => {
    expect(
      reportSchema.safeParse({ postId: otherId, reason: "Other", details: "x".repeat(1000) })
        .success,
    ).toBe(true);
    expect(
      reportSchema.safeParse({ postId: otherId, reason: "Other", details: "x".repeat(1001) })
        .success,
    ).toBe(false);
  });
});
