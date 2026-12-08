import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Flag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth";
import { reportPost } from "@/lib/safety-api";
import { REPORT_REASONS } from "@/lib/safety-rules";
export function ReportPostButton({ postId }: { postId: string }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>("Spam");
  const [details, setDetails] = useState("");
  const mutation = useMutation({
    mutationFn: () => reportPost({ postId, reason, details }),
    onSuccess: () => {
      setOpen(false);
      setDetails("");
      toast.success("Report submitted. Thank you.");
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        aria-label="Report Post"
        title="Report Post"
        onClick={() => {
          if (!user) {
            toast.error("Sign in to report posts.");
            return;
          }
          setOpen(true);
        }}
      >
        <Flag className="h-4 w-4" />
        <span className="text-xs">Report</span>
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Report Post</DialogTitle>
            <DialogDescription>
              Your report is private and is not shown to the post's author.
            </DialogDescription>
          </DialogHeader>
          <Label htmlFor="report-reason">Reason</Label>
          <Select value={reason} onValueChange={setReason}>
            <SelectTrigger id="report-reason">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {REPORT_REASONS.map((r) => (
                <SelectItem key={r} value={r}>
                  {r}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Label htmlFor="report-details">Details (optional)</Label>
          <Textarea
            id="report-details"
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            maxLength={1000}
          />
          <Button disabled={mutation.isPending} onClick={() => mutation.mutate()}>
            {mutation.isPending ? "Submitting..." : "Submit Report"}
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
