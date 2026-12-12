"use client";

import { useEffect, useState } from "react";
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
import { Input } from "@/components/ui/input";
import { useWorkspaceId } from "@/hooks/use-workspace-id";
import { useGetWorkspace } from "@/features/workspaces/api/use-get-workspace-by-id";
import { useUpdateWorkspace } from "@/features/workspaces/api/use-update-workspace";
import { usePreferencesModal } from "@/features/workspaces/store/use-preferences-modal";

export const PreferencesModal = () => {
  const workspaceId = useWorkspaceId();
  const [open, setOpen] = usePreferencesModal();
  const { data: workspace } = useGetWorkspace({ id: workspaceId });
  const { mutate: updateWorkspace, isPending } = useUpdateWorkspace();
  const [name, setName] = useState("");

  useEffect(() => {
    if (open) {
      setName(workspace?.name ?? "");
    }
  }, [open, workspace?.name]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextName = name.trim();
    if (!nextName) return;

    await updateWorkspace(
      { id: workspaceId, name: nextName },
      {
        onSuccess() {
          toast.success("Workspace updated");
          setOpen(false);
        },
        onError(error) {
          toast.error(error.message);
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Preferences</DialogTitle>
          <DialogDescription>
            Update settings for this workspace.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="workspace-name" className="text-sm font-medium">
              Workspace name
            </label>
            <Input
              id="workspace-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isPending}
              minLength={1}
              required
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending || !name.trim()}>
              {isPending ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
