import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Profile = Tables<"profiles">;

export function useAuth() {
  const queryClient = useQueryClient();

  const userQuery = useQuery({
    queryKey: ["auth-user"],
    queryFn: async () => {
      const { data, error } = await supabase.auth.getUser();
      if (error) return null;
      return data.user ?? null;
    },
    staleTime: 60_000,
  });

  const userId = userQuery.data?.id ?? null;

  const profileQuery = useQuery({
    queryKey: ["my-profile", userId],
    queryFn: async () => {
      if (!userId) return null;
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: Boolean(userId),
    staleTime: 30_000,
  });

  const signOut = async () => {
    await supabase.auth.signOut();
    queryClient.setQueryData(["auth-user"], null);
    queryClient.removeQueries({ queryKey: ["my-profile"] });
    queryClient.removeQueries({ queryKey: ["conversations"] });
    queryClient.removeQueries({ queryKey: ["chat-messages"] });
  };

  return {
    user: userQuery.data ?? null,
    profile: profileQuery.data ?? null,
    isLoading: userQuery.isLoading || (Boolean(userId) && profileQuery.isLoading),
    signOut,
  };
}