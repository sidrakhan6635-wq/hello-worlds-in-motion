import { z } from "zod";

export const REPORT_REASONS = [
  "Spam",
  "Harassment",
  "Hate or violence",
  "Sexual content",
  "Other",
] as const;
export const reportSchema = z.object({
  postId: z.uuid(),
  reason: z.enum(REPORT_REASONS),
  details: z.string().trim().max(1000),
});
export const userReportSchema = z.object({
  reportedId: z.uuid(),
  reason: z.enum(REPORT_REASONS),
  details: z.string().trim().max(1000),
});
export const deleteAccountSchema = z.object({ confirmation: z.literal("DELETE") });
export function validateBlockTarget(viewerId: string, targetId: string) {
  z.uuid().parse(targetId);
  if (viewerId === targetId) throw new Error("You cannot block yourself.");
  return targetId;
}
