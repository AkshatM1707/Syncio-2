"use client";

import { Copy } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useCurrentMember } from "@/features/members/api/use-current-member";
import { useGetWorkspace } from "@/features/workspaces/api/use-get-workspace-by-id";
import { useNewJoinCode } from "@/features/workspaces/api/use-new-join-code";
import { getJoinLink } from "@/features/workspaces/lib/join-link";
import { useConfirm } from "@/hooks/use-confirm";
import { useWorkspaceId } from "@/hooks/use-workspace-id";

interface InviteModalProps {
  open: boolean;
  setOpen: (open: boolean) => void;
}

export const InviteModal = ({ open, setOpen }: InviteModalProps) => {
  const workspaceId = useWorkspaceId();
  const { data: workspace, isLoading } = useGetWorkspace({ id: workspaceId });
  const { data: currentMember } = useCurrentMember({ workspaceId });
  const { mutate: generateNewJoinCode, isPending } = useNewJoinCode();
  const isAdmin = currentMember?.role === "admin";
  const [ConfirmDialog, confirm] = useConfirm({
    title: "Generate a new join code?",
    message:
      "This replaces the current code. Anyone with the previous code will no longer be able to join this workspace.",
    variant: "destructive",
    confirmText: "Change code",
  });

  const workspaceName = isLoading
    ? "this workspace"
    : (workspace?.name ?? "this workspace");
  const joinCode = workspace?.joinCode;

  const handleNewJoinCode = async () => {
    const ok = await confirm();
    if (!ok) return;

    await generateNewJoinCode(
      { id: workspaceId },
      {
        onSuccess() {
          toast.success("New join code generated");
        },
        onError(error) {
          toast.error(error.message);
        },
      },
    );
  };

  const handleCopyJoinCode = async () => {
    if (!workspaceId || !joinCode) return;

    try {
      await navigator.clipboard.writeText(getJoinLink(workspaceId));
      toast.success("Invite link copied");
    } catch {
      toast.error("Failed to copy join code");
    }
  };

  return (
    <>
      <ConfirmDialog />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="gap-0 overflow-hidden border-none bg-[#F8F8F8] p-0 shadow-xl sm:max-w-lg sm:rounded-xl [&>button]:right-4 [&>button]:top-4 [&>button]:text-muted-foreground">
          <DialogHeader className="border-b bg-white p-4 pr-12 text-left">
            <DialogTitle className="text-lg font-bold tracking-tight">
              Invite people to {workspaceName}
            </DialogTitle>
            <DialogDescription>
              Use the code below to invite people to workspace
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-y-4 p-4">
            <div className="flex flex-col items-center gap-3 rounded-lg bg-white px-5 py-8 shadow-[0_0_0_1px_rgba(29,28,29,0.13)]">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Join code
              </p>
              <p className="font-mono text-4xl font-bold tracking-[0.3em]">
                {isLoading ? "······" : (joinCode ?? "—")}
              </p>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={!joinCode}
                onClick={handleCopyJoinCode}
              >
                Copy code
                <Copy className="size-4" />
              </Button>
            </div>

            <div className="flex items-center justify-between">
              {isAdmin ? (
                <Button
                  type="button"
                  variant="outline"
                  disabled={isPending}
                  onClick={handleNewJoinCode}
                >
                  {isPending ? "Generating..." : "New code"}
                </Button>
              ) : (
                <span />
              )}
              <Button type="button" onClick={() => setOpen(false)}>
                Close
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
