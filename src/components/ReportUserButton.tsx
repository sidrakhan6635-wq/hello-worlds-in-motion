import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { reportUser } from "@/lib/safety-api";
import { REPORT_REASONS } from "@/lib/safety-rules";

interface ReportUserDialogProps {
  targetId: string;
  name: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ReportUserDialog({ targetId, name, open, onOpenChange }: ReportUserDialogProps) {
  const [reason, setReason] = useState<string>("Spam");
  const [details, setDetails] = useState("");
  const mutation = useMutation({
    mutationFn: () => reportUser({ reportedId: targetId, reason, details }),
    onSuccess: () => {
      onOpenChange(false);
      setDetails("");
      toast.success("Report submitted. Thank you.");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100%-2rem)] sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Report {name}</DialogTitle>
          <DialogDescription>Your report is private and is not shown to this account.</DialogDescription>
        </DialogHeader>
        <Label htmlFor="report-user-reason">Reason</Label>
        <Select value={reason} onValueChange={setReason}>
          <SelectTrigger id="report-user-reason">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {REPORT_REASONS.map((item) => (
              <SelectItem key={item} value={item}>{item}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Label htmlFor="report-user-details">Details (optional)</Label>
        <Textarea
          id="report-user-details"
          value={details}
          onChange={(event) => setDetails(event.target.value)}
          maxLength={1000}
        />
        <Button disabled={mutation.isPending} onClick={() => mutation.mutate()}>
          {mutation.isPending ? "Submitting..." : "Submit Report"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
