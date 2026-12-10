import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Ban } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth";
import { fetchBlocks, setUserBlocked } from "@/lib/safety-api";

interface BlockUserDialogProps {
  targetId: string;
  name: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function BlockUserDialog({ targetId, name, open, onOpenChange }: BlockUserDialogProps) {
  const { user } = useAuth();
  const cache = useQueryClient();
  const blocks = useQuery({
    queryKey: ["user-blocks", user?.id],
    queryFn: fetchBlocks,
    enabled: Boolean(user) && open,
  });
  const blocked = blocks.data?.some((block) => block.blocked_id === targetId) ?? false;
  const mutation = useMutation({
    mutationFn: () => setUserBlocked(targetId, !blocked),
    onSuccess: async () => {
      onOpenChange(false);
      await cache.invalidateQueries();
      toast.success(blocked ? "User unblocked." : "User blocked.");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100%-2rem)] sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{blocked ? "Unblock" : "Block"} {name}?</DialogTitle>
          <DialogDescription>
            {blocked
              ? "You can see each other's public posts and message again. Previous follows will not be restored."
              : "Posts and messages between you will be hidden. Neither account can follow or message the other while blocked."}
          </DialogDescription>
        </DialogHeader>
        <Button
          variant={blocked ? "default" : "destructive"}
          disabled={mutation.isPending || blocks.isLoading}
          onClick={() => mutation.mutate()}
        >
          {mutation.isPending ? "Please wait..." : blocked ? "Unblock User" : "Block User"}
        </Button>
        <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
      </DialogContent>
    </Dialog>
  );
}

export function BlockUserButton({ targetId, name }: { targetId: string; name: string }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const blocks = useQuery({
    queryKey: ["user-blocks", user?.id],
    queryFn: fetchBlocks,
    enabled: Boolean(user),
  });
  const blocked = blocks.data?.some((block) => block.blocked_id === targetId) ?? false;

  if (user?.id === targetId) return null;
  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        className="text-destructive"
        onClick={() => {
          if (!user) {
            toast.error("Sign in to block users.");
            return;
          }
          setOpen(true);
        }}
      >
        <Ban className="h-4 w-4" />
        {blocked ? "Unblock User" : "Block User"}
      </Button>
      <BlockUserDialog targetId={targetId} name={name} open={open} onOpenChange={setOpen} />
    </>
  );
}
