"use client";

import { useRouter } from "next/navigation";
import { Copy, Users } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useWorkspaceId } from "@/hooks/use-workspace-id";
import { useGetWorkspace } from "@/features/workspaces/api/use-get-workspace-by-id";
import { getJoinLink } from "@/features/workspaces/lib/join-link";
import { useWorkspaceInfoModal } from "@/features/workspaces/store/use-workspace-info-modal";

export const WorkspaceInfoModal = () => {
  const router = useRouter();
  const workspaceId = useWorkspaceId();
  const [open, setOpen] = useWorkspaceInfoModal();
  const { data: workspace, isLoading } = useGetWorkspace({ id: workspaceId });

  const handleCopyJoinCode = async () => {
    if (!workspace?.joinCode) return;

    try {
      await navigator.clipboard.writeText(getJoinLink(workspaceId));
      toast.success("Invite link copied");
    } catch {
      toast.error("Failed to copy join code");
    }
  };

  const handleViewMembers = () => {
    setOpen(false);
    router.push(`/workspace/${workspaceId}/members`);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isLoading
              ? "Loading workspace..."
              : (workspace?.name ?? "Workspace")}
          </DialogTitle>
          <DialogDescription>
            Share this join code to add a new member.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Join code
            </p>
            <div className="flex items-center gap-2">
              <code className="flex-1 rounded-md border bg-muted px-3 py-2 text-sm font-mono tracking-widest">
                {isLoading ? "······" : (workspace?.joinCode ?? "—")}
              </code>
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={!workspace?.joinCode}
                onClick={handleCopyJoinCode}
                aria-label="Copy join code"
              >
                <Copy className="size-4" />
              </Button>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => setOpen(false)}
          >
            Close
          </Button>
          <Button type="button" onClick={handleViewMembers}>
            <Users className="size-4" />
            View members
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
