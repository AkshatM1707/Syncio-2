"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FaChevronDown } from "react-icons/fa";
import { Trash } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useConfirm } from "@/hooks/use-confirm";
import { useChannelId } from "@/hooks/use-channel-id";
import { useWorkspaceId } from "@/hooks/use-workspace-id";
import { useCurrentMember } from "@/features/members/api/use-current-member";
import { useRemoveChannel } from "@/features/channels/api/use-remove-channel";
import { useUpdateChannel } from "@/features/channels/api/use-update-channel";

interface ChannelHeaderProps {
  name: string;
}

export const ChannelHeader = ({ name }: ChannelHeaderProps) => {
  const router = useRouter();
  const channelId = useChannelId();
  const workspaceId = useWorkspaceId();
  const { data: currentMember } = useCurrentMember({ workspaceId });
  const isAdmin = currentMember?.role === "admin";

  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(name);
  const [isEditing, setIsEditing] = useState(false);

  const { mutate: updateChannel, isPending: isUpdating } = useUpdateChannel();
  const { mutate: removeChannel, isPending: isRemoving } = useRemoveChannel();

  const [EditDialog, confirmEdit] = useConfirm({
    title: "Rename this channel?",
    message:
      "You can change the channel name. This updates it for everyone in the workspace.",
    variant: "default",
    confirmText: "Edit",
  });

  const [DeleteDialog, confirmDelete] = useConfirm({
    title: "Delete this channel?",
    message: `This permanently deletes #${name || "this channel"} and its messages. This cannot be undone.`,
    variant: "destructive",
    confirmText: "Delete channel",
  });

  useEffect(() => {
    setValue(name);
    if (!open) {
      setIsEditing(false);
    }
  }, [name, open]);

  const handleEdit = async () => {
    const ok = await confirmEdit();
    if (!ok || !channelId) return;

    setValue(name);
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setValue(name);
    setIsEditing(false);
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nextName = value.trim().replace(/^#+/, "");
    if (!nextName || !channelId) return;

    await updateChannel(
      { id: channelId, name: nextName },
      {
        onSuccess() {
          toast.success("Channel updated");
          setIsEditing(false);
        },
        onError(error) {
          toast.error(error.message);
        },
      },
    );
  };

  const handleRemove = async () => {
    const ok = await confirmDelete();
    if (!ok || !channelId) return;

    await removeChannel(
      { id: channelId },
      {
        onSuccess() {
          toast.success("Channel deleted");
          setOpen(false);
          router.replace(`/workspace/${workspaceId}`);
        },
        onError(error) {
          toast.error(error.message);
        },
      },
    );
  };

  return (
    <>
      <EditDialog />
      <DeleteDialog />
      <header className="flex h-[49px] shrink-0 items-center border-b bg-white px-4">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-auto w-auto max-w-full justify-start gap-1.5 overflow-hidden px-2 py-1.5 text-lg font-semibold text-foreground hover:bg-accent"
              aria-label={`${name} channel options`}
            >
              <span className="truncate"># {name}</span>
              <FaChevronDown className="size-2.5 shrink-0" />
            </Button>
          </DialogTrigger>
          <DialogContent className="gap-0 overflow-hidden border-none bg-[#F8F8F8] p-0 shadow-xl sm:max-w-lg sm:rounded-xl [&>button]:right-4 [&>button]:top-4 [&>button]:text-muted-foreground">
            <DialogHeader className="border-b bg-white p-4 pr-12 text-left">
              <DialogTitle className="text-lg font-bold tracking-tight">
                # {name}
              </DialogTitle>
              <DialogDescription className="sr-only">
                Rename or delete this channel.
              </DialogDescription>
            </DialogHeader>

            <div className="flex flex-col gap-y-2 p-4">
              <div className="rounded-lg bg-white px-5 py-4 shadow-[0_0_0_1px_rgba(29,28,29,0.13)]">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold">Channel name</p>
                  {isAdmin && !isEditing && (
                    <button
                      type="button"
                      className="text-sm font-semibold text-[#1264a3] hover:underline"
                      onClick={handleEdit}
                    >
                      Edit
                    </button>
                  )}
                </div>

                {isEditing ? (
                  <form className="mt-2 space-y-3" onSubmit={handleSave}>
                    <div className="flex items-center gap-1 rounded-md border px-3 focus-within:ring-2 focus-within:ring-ring">
                      <span className="text-muted-foreground">#</span>
                      <Input
                        value={value}
                        onChange={(e) => setValue(e.target.value)}
                        disabled={isUpdating}
                        required
                        autoFocus
                        minLength={1}
                        maxLength={80}
                        placeholder="e.g. marketing"
                        className="border-0 shadow-none focus-visible:ring-0"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={isUpdating}
                        onClick={handleCancelEdit}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={isUpdating || !value.trim()}
                      >
                        {isUpdating ? "Saving..." : "Save"}
                      </Button>
                    </div>
                  </form>
                ) : (
                  <p className="text-sm"># {name}</p>
                )}
              </div>

              {isAdmin && (
                <button
                  type="button"
                  disabled={isRemoving}
                  onClick={handleRemove}
                  className="flex cursor-pointer items-center gap-x-2 rounded-lg bg-white px-5 py-4 text-[#E01E5A] shadow-[0_0_0_1px_rgba(29,28,29,0.13)] hover:bg-gray-50 disabled:opacity-50"
                >
                  <Trash className="size-4" />
                  <p className="text-sm font-semibold">Delete channel</p>
                </button>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </header>
    </>
  );
};
