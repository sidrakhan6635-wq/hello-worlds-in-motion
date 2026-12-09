import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LogOut, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { fetchBlocks, setUserBlocked } from "@/lib/safety-api";
import { deleteOwnAccount } from "@/lib/safety.functions";
import { deleteAccountSchema } from "@/lib/safety-rules";
import { LegalLinks } from "./LegalLinks";
export function AccountSafetySettings() {
  const { user, signOut } = useAuth();
  const cache = useQueryClient();
  const navigate = useNavigate();
  const deleteAccount = useServerFn(deleteOwnAccount);
  const [open, setOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const blocks = useQuery({
    queryKey: ["user-blocks", user?.id],
    queryFn: fetchBlocks,
    enabled: Boolean(user),
  });
  const unblock = useMutation({
    mutationFn: (id: string) => setUserBlocked(id, false),
    onSuccess: async () => {
      await cache.invalidateQueries();
      toast.success("User unblocked.");
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const deletion = useMutation({
    mutationFn: () => deleteAccount({ data: deleteAccountSchema.parse({ confirmation }) }),
    onSuccess: async () => {
      await supabase.auth.signOut({ scope: "local" });
      cache.clear();
      setOpen(false);
      toast.success("Your account has been deleted.");
      await navigate({ to: "/auth" });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await signOut();
      toast.success("Logged out successfully.");
      await navigate({ to: "/auth" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not log out.");
    } finally {
      setLoggingOut(false);
    }
  };
  return (
    <section className="border-t border-border px-4 mt-6 pt-4 space-y-3">
      <h2 className="font-display font-bold">Settings</h2>
      <h3 className="text-sm font-semibold">Blocked accounts</h3>
      {blocks.isError ? (
        <p className="text-sm text-destructive">Could not load blocked accounts.</p>
      ) : blocks.data?.length ? (
        blocks.data.map((b) => (
          <div key={b.id} className="flex items-center justify-between gap-2 text-sm">
            <span className="min-w-0 truncate">{b.profile?.display_name ?? "Blocked account"}</span>
            <Button
              size="sm"
              variant="outline"
              disabled={unblock.isPending}
              onClick={() => unblock.mutate(b.blocked_id)}
            >
              Unblock
            </Button>
          </div>
        ))
      ) : (
        <p className="text-xs text-muted-foreground">No blocked accounts.</p>
      )}
      <LegalLinks />
      <Button
        type="button"
        variant="outline"
        className="mx-auto flex w-44 px-6 text-destructive border-destructive/30"
        onClick={() => {
          setConfirmation("");
          setOpen(true);
        }}
      >
        <Trash2 className="h-4 w-4" />
        Delete Account
      </Button>
      <Button
        type="button"
        variant="outline"
        className="mx-auto flex w-44 px-6"
        disabled={loggingOut}
        onClick={handleLogout}
      >
        <LogOut className="h-4 w-4" />
        {loggingOut ? "Logging out..." : "Logout"}
      </Button>
      <Dialog
        open={open}
        onOpenChange={(value) => {
          if (!deletion.isPending) setOpen(value);
        }}
      >
        <DialogContent className="max-w-[calc(100%-2rem)] sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete your account permanently?</DialogTitle>
            <DialogDescription>
              Your profile, posts, messages, interactions and uploaded photos will be removed. This
              cannot be undone. Copies saved by others are not removed.
            </DialogDescription>
          </DialogHeader>
          <Label htmlFor="delete-confirmation">Type DELETE to confirm</Label>
          <Input
            id="delete-confirmation"
            value={confirmation}
            disabled={deletion.isPending}
            onChange={(e) => setConfirmation(e.target.value)}
            autoComplete="off"
          />
          <Button
            variant="destructive"
            disabled={confirmation !== "DELETE" || deletion.isPending}
            onClick={() => deletion.mutate()}
          >
            {deletion.isPending ? "Deleting..." : "Permanently Delete Account"}
          </Button>
          <Button variant="outline" disabled={deletion.isPending} onClick={() => setOpen(false)}>
            Cancel
          </Button>
        </DialogContent>
      </Dialog>
    </section>
  );
}
