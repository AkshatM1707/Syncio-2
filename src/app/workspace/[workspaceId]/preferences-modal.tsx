"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Trash } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useConfirm } from "@/hooks/use-confirm";
import { useWorkspaceId } from "@/hooks/use-workspace-id";
import { useUpdateWorkspace } from "@/features/workspaces/api/use-update-workspace";
import { useRemoveWorkspace } from "@/features/workspaces/api/use-remove-workspace";

interface PreferencesModalProps {
  open: boolean;
  setOpen: (open: boolean) => void;
  initialValue: string;
}

export const PreferencesModal = ({
  open,
  setOpen,
  initialValue,
}: PreferencesModalProps) => {
  const router = useRouter();
  const workspaceId = useWorkspaceId();
  const [name, setName] = useState(initialValue);
  const [isEditing, setIsEditing] = useState(false);

  const { mutate: updateWorkspace, isPending: isUpdating } =
    useUpdateWorkspace();
  const { mutate: removeWorkspace, isPending: isRemoving } =
    useRemoveWorkspace();

  const [ConfirmDialog, confirm] = useConfirm({
    title: "Delete this workspace?",
    message: `This permanently deletes ${initialValue || "this workspace"} and all of its channels, messages, and members. This cannot be undone.`,
    variant: "destructive",
    confirmText: "Delete workspace",
  });

  useEffect(() => {
    setName(initialValue);
    if (!open) {
      setIsEditing(false);
    }
  }, [initialValue, open]);

  const handleCancelEdit = () => {
    setName(initialValue);
    setIsEditing(false);
  };

  const handleEdit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nextName = name.trim();
    if (!nextName) return;

    await updateWorkspace(
      { id: workspaceId, name: nextName },
      {
        onSuccess() {
          toast.success("Workspace updated");
          setIsEditing(false);
        },
        onError(error) {
          toast.error(error.message);
        },
      },
    );
  };

  const handleRemove = async () => {
    const ok = await confirm();
    if (!ok) return;

    await removeWorkspace(
      { id: workspaceId },
      {
        onSuccess() {
          toast.success("Workspace deleted");
          setOpen(false);
          router.replace("/");
        },
        onError(error) {
          toast.error(error.message);
        },
      },
    );
  };

  return (
    <>
      <ConfirmDialog />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="gap-0 overflow-hidden border-none bg-[#F8F8F8] p-0 shadow-xl sm:max-w-lg sm:rounded-xl [&>button]:right-4 [&>button]:top-4 [&>button]:text-muted-foreground">
          <DialogHeader className="border-b bg-white p-4 pr-12 text-left">
            <DialogTitle className="text-lg font-bold tracking-tight">
              {initialValue || "Preferences"}
            </DialogTitle>
            <DialogDescription className="sr-only">
              Rename or delete this workspace.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-y-2 p-4">
            <div className="rounded-lg bg-white px-5 py-4 shadow-[0_0_0_1px_rgba(29,28,29,0.13)]">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold">Workspace name</p>
                {!isEditing && (
                  <button
                    type="button"
                    className="text-sm font-semibold text-[#1264a3] hover:underline"
                    onClick={() => {
                      setName(initialValue);
                      setIsEditing(true);
                    }}
                  >
                    Edit
                  </button>
                )}
              </div>

              {isEditing ? (
                <form className="mt-2 space-y-3" onSubmit={handleEdit}>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    disabled={isUpdating}
                    required
                    autoFocus
                    minLength={1}
                    maxLength={80}
                    placeholder="Workspace name e.g. 'Work', 'Personal', 'Home'"
                  />
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={isUpdating}
                      onClick={handleCancelEdit}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={isUpdating || !name.trim()}>
                      {isUpdating ? "Saving..." : "Save"}
                    </Button>
                  </div>
                </form>
              ) : (
                <p className="text-sm">{initialValue}</p>
              )}
            </div>

            <button
              type="button"
              disabled={isRemoving}
              onClick={handleRemove}
              className="flex cursor-pointer items-center gap-x-2 rounded-lg bg-white px-5 py-4 text-[#E01E5A] shadow-[0_0_0_1px_rgba(29,28,29,0.13)] hover:bg-gray-50 disabled:opacity-50"
            >
              <Trash className="size-4" />
              <p className="text-sm font-semibold">Delete workspace</p>
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
