import { supabase } from "@/integrations/supabase/client";
import { reportSchema, userReportSchema, validateBlockTarget } from "./safety-rules";

export async function reportPost(input: { postId: string; reason: string; details: string }) {
  const data = reportSchema.parse(input);
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) throw new Error("Sign in to report posts.");
  const { error } = await supabase
    .from("post_reports")
    .insert({
      reporter_id: auth.user.id,
      post_id: data.postId,
      reason: data.reason,
      details: data.details,
    });
  if (error?.code === "23505") throw new Error("You have already reported this post.");
  if (error) throw error;
}
export async function reportUser(input: { reportedId: string; reason: string; details: string }) {
  const data = userReportSchema.parse(input);
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) throw new Error("Sign in to report users.");
  if (auth.user.id === data.reportedId) throw new Error("You cannot report yourself.");
  const { error } = await supabase.from("user_reports").insert({
    reporter_id: auth.user.id,
    reported_id: data.reportedId,
    reason: data.reason,
    details: data.details,
  });
  if (error?.code === "23505") throw new Error("You have already reported this user.");
  if (error) throw error;
}

export async function fetchBlocks() {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return [];
  const { data, error } = await supabase
    .from("user_blocks")
    .select("*, profile:profiles!user_blocks_blocked_id_fkey(display_name, username)")
    .eq("blocker_id", auth.user.id);
  if (error) throw error;
  return data ?? [];
}
export async function setUserBlocked(targetId: string, blocked: boolean) {
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) throw new Error("Sign in to block users.");
  validateBlockTarget(auth.user.id, targetId);
  const result = blocked
    ? await supabase.from("user_blocks").insert({ blocker_id: auth.user.id, blocked_id: targetId })
    : await supabase
        .from("user_blocks")
        .delete()
        .eq("blocker_id", auth.user.id)
        .eq("blocked_id", targetId);
  if (result.error && result.error.code !== "23505") throw result.error;
}
