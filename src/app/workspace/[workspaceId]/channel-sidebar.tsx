"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Hash, Loader2, Plus } from "lucide-react";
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
import { useChannelId } from "@/hooks/use-channel-id";
import { useGetWorkspace } from "@/features/workspaces/api/use-get-workspace-by-id";
import { useGetChannels } from "@/features/channels/api/use-get-channels";
import { useGetChannel } from "@/features/channels/api/use-get-channel";
import { useCreateChannel } from "@/features/channels/api/use-create-channel";
import { cn } from "@/lib/utils";

export const ChannelSidebar = () => {
  const router = useRouter();
  const workspaceId = useWorkspaceId();
  const channelId = useChannelId();

  const { data: workspace, isLoading: workspaceLoading } = useGetWorkspace({
    id: workspaceId,
  });
  const { data: channels, isLoading: channelsLoading } = useGetChannels({
    workspaceId,
  });
  const { data: activeChannel, isLoading: activeChannelLoading } =
    useGetChannel({ channelId });

  const { mutate: createChannel, isPending: isCreating } = useCreateChannel();
  const [createOpen, setCreateOpen] = useState(false);
  const [newChannelName, setNewChannelName] = useState("");

  const headerLoading =
    workspaceLoading || (channelId !== undefined && activeChannelLoading);
  const headerTitle = activeChannel
    ? activeChannel.name
    : workspace?.name ?? "Channels";

  const handleCreateChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newChannelName.trim();
    if (!name) return;

    await createChannel(
      { workspaceId, name },
      {
        onSuccess(id) {
          toast.success("Channel created");
          setCreateOpen(false);
          setNewChannelName("");
          if (id) {
            router.push(`/workspace/${workspaceId}/channel/${id}`);
          }
        },
        onError(error) {
          toast.error(error.message);
        },
      }
    );
  };

  return (
    <aside className="flex h-full w-full min-w-0 flex-col bg-[#3F1543] text-white border-r border-black/20">
      <header className="flex h-[49px] shrink-0 items-center border-b border-white/10 px-4">
        {headerLoading ? (
          <Loader2 className="size-4 animate-spin text-white/70" />
        ) : (
          <h2 className="truncate text-[15px] font-semibold leading-tight">
            {activeChannel && (
              <span className="text-white/70 font-normal mr-0.5">#</span>
            )}
            {headerTitle}
          </h2>
        )}
      </header>

      <div className="flex min-h-0 flex-1 flex-col px-2 py-3">
        <div className="mb-1 flex items-center justify-between px-2">
          <span className="text-xs font-medium uppercase tracking-wide text-white/60">
            Channels
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-6 text-white/70 hover:bg-white/10 hover:text-white"
            onClick={() => setCreateOpen(true)}
            aria-label="Create channel"
          >
            <Plus className="size-4" />
          </Button>
        </div>

        <nav className="min-h-0 flex-1 space-y-0.5 overflow-y-auto">
          {channelsLoading ? (
            <div className="flex justify-center py-6">
              <Loader2 className="size-5 animate-spin text-white/50" />
            </div>
          ) : channels?.length ? (
            channels.map((channel) => {
              const isActive = channelId === channel._id;

              return (
                <Link
                  key={channel._id}
                  href={`/workspace/${workspaceId}/channel/${channel._id}`}
                  className={cn(
                    "flex items-center gap-1.5 rounded-md px-2 py-1 text-[15px] transition-colors",
                    isActive
                      ? "bg-[#1164A3] text-white font-medium"
                      : "text-white/90 hover:bg-white/10"
                  )}
                >
                  <Hash
                    className={cn(
                      "size-4 shrink-0",
                      isActive ? "text-white" : "text-white/60"
                    )}
                  />
                  <span className="truncate">{channel.name}</span>
                </Link>
              );
            })
          ) : (
            <p className="px-2 py-4 text-center text-xs text-white/50">
              No channels yet. Create one to get started.
            </p>
          )}
        </nav>
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create a channel</DialogTitle>
            <DialogDescription>
              Channels are where your team communicates. Pick a short, clear
              name.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateChannel} className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Workspace: <span className="font-medium">{workspace?.name}</span>
            </p>
            <div className="flex items-center gap-1 rounded-md border px-3 focus-within:ring-2 focus-within:ring-ring">
              <span className="text-muted-foreground">#</span>
              <Input
                value={newChannelName}
                onChange={(e) => setNewChannelName(e.target.value)}
                placeholder="e.g. marketing"
                className="border-0 shadow-none focus-visible:ring-0"
                disabled={isCreating}
                autoFocus
                minLength={1}
                required
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isCreating}>
                {isCreating ? "Creating..." : "Create"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </aside>
  );
};