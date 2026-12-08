import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { deleteAccountSchema } from "./safety-rules";

export const deleteOwnAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => deleteAccountSchema.parse(input))
  .handler(async ({ context }) => {
    // The verified bearer identity is the only deletion target; never accept a user ID.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const bucket = supabaseAdmin.storage.from("media");
    for (const folder of ["avatars", "covers", "posts", "messages"]) {
      const prefix = `${context.userId}/${folder}`;
      while (true) {
        const { data, error } = await bucket.list(prefix, { limit: 100 });
        if (error) throw new Error("Could not remove your photos. Please try again.");
        if (!data?.length) break;
        const { error: removeError } = await bucket.remove(
          data.map((file) => `${prefix}/${file.name}`),
        );
        if (removeError) throw new Error("Could not remove your photos. Please try again.");
      }
    }
    // Profile FK cascades remove posts, comments, likes, follows, messages, reports and blocks.
    const { error } = await supabaseAdmin.auth.admin.deleteUser(context.userId);
    if (error) throw new Error("Could not delete your account. Please try again.");
    return { deleted: true };
  });
