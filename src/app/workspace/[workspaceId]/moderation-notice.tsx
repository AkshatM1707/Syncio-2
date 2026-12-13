"use client";

import { useState } from "react";
import { useQuery } from "convex/react";

import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useRemoveMessage } from "@/features/messages/api/use-remove-message";
import { useWorkspaceId } from "@/hooks/use-workspace-id";
import { toast } from "sonner";

export const ModerationNotice = () => {
  const workspaceId = useWorkspaceId();
  const flags = useQuery(api.moderationRecords.myFlags, { workspaceId });
  const { mutate: removeMessage, isPending } = useRemoveMessage();
  const [hidden, setHidden] = useState<Id<"moderationResults">[]>([]);

  const flag = flags?.find((item) => !hidden.includes(item.resultId));
  if (!flag) return null;

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) setHidden((current) => [...current, flag.resultId]);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>This message was flagged</DialogTitle>
          <DialogDescription>
            It was classified as {flag.category.replaceAll("_", " ")} (
            {flag.severity} severity). {flag.explanation} Delete the message if
            you want to remove it.
          </DialogDescription>
        </DialogHeader>
        <p className="rounded-md bg-muted px-3 py-2 text-sm whitespace-pre-wrap">
          {flag.body}
        </p>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => setHidden((current) => [...current, flag.resultId])}
          >
            Not now
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isPending}
            onClick={() => {
              void removeMessage(
                { id: flag.messageId },
                {
                  onSuccess() {
                    toast.success("Message deleted");
                  },
                  onError(error) {
                    toast.error(error.message);
                  },
                },
              );
            }}
          >
            Delete message
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
