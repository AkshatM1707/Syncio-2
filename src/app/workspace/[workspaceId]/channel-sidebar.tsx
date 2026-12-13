"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useToggle } from "react-use";
import { useUser } from "@clerk/nextjs";
import {
  ChevronDown,
  Hash,
  Loader2,
  MessageSquareText,
  Plus,
  SendHorizonal,
  ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { useMemberId } from "@/hooks/use-member-id";
import { useGetWorkspace } from "@/features/workspaces/api/use-get-workspace-by-id";
import { useGetChannels } from "@/features/channels/api/use-get-channels";
import { useCreateChannel } from "@/features/channels/api/use-create-channel";
import { useGetMembers } from "@/features/members/api/use-get-members";
import { useCurrentMember } from "@/features/members/api/use-current-member";
import { useInviteModal } from "@/features/workspaces/store/use-invite-modal";
import { Hint } from "@/components/hint";
import { memberDisplayName } from "@/features/auth/lib/profile";
import { useDrafts } from "@/features/messages/lib/drafts";
import { WorkspaceHeader } from "./workspace-header";
import { cn } from "@/lib/utils";

export const ChannelSidebar = () => {
  const router = useRouter();
  const workspaceId = useWorkspaceId();
  const channelId = useChannelId();
  const memberId = useMemberId();
  const { user } = useUser();

  const pathname = usePathname();
  const threadsHref = `/workspace/${workspaceId}/threads`;
  const draftsHref = `/workspace/${workspaceId}/drafts`;
  const moderationHref = `/workspace/${workspaceId}/moderation`;
  const drafts = useDrafts(workspaceId);
  const threadsActive = pathname === threadsHref;
  const draftsActive = pathname === draftsHref;
  const moderationActive = pathname === moderationHref;

  const { data: workspace } = useGetWorkspace({
    id: workspaceId,
  });
  const { data: channels, isLoading: channelsLoading } = useGetChannels({
    workspaceId,
  });
  const { data: members, isLoading: membersLoading } = useGetMembers({
    workspaceId,
  });
  const { data: currentMember } = useCurrentMember({ workspaceId });

  const { mutate: createChannel, isPending: isCreating } = useCreateChannel();
  const [, setInviteOpen] = useInviteModal();
  const [createOpen, setCreateOpen] = useState(false);
  const [newChannelName, setNewChannelName] = useState("");
  const [showChannels, toggleChannels] = useToggle(true);
  const [showMembers, toggleMembers] = useToggle(true);

  const sortedMembers = [...(members ?? [])].sort((a, b) =>
    memberDisplayName(a.user.name).localeCompare(
      memberDisplayName(b.user.name),
    ),
  );
  const isAdmin = currentMember?.role === "admin";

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
      },
    );
  };

  return (
    <aside className="flex h-full w-full min-w-0 flex-col bg-[#3F1543] text-white border-r border-black/20">
      <WorkspaceHeader />

      <div className="flex min-h-0 flex-1 flex-col px-2 py-3">
        <nav className="mb-3 space-y-0.5">
          <Link
            href={threadsHref}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-2 py-1 text-[15px] transition-colors",
              threadsActive
                ? "bg-[#1164A3] font-medium text-white"
                : "text-white/90 hover:bg-white/10",
            )}
          >
            <MessageSquareText
              className={cn(
                "size-4 shrink-0",
                threadsActive ? "text-white" : "text-white/60",
              )}
            />
            <span className="truncate">Threads</span>
          </Link>
          <Link
            href={draftsHref}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-2 py-1 text-[15px] transition-colors",
              draftsActive
                ? "bg-[#1164A3] font-medium text-white"
                : "text-white/90 hover:bg-white/10",
            )}
          >
            <SendHorizonal
              className={cn(
                "size-4 shrink-0",
                draftsActive ? "text-white" : "text-white/60",
              )}
            />
            <span className="truncate">Drafts and sent</span>
            {drafts.length > 0 ? (
              <span className="ml-auto shrink-0 rounded-full bg-white/20 px-1.5 text-xs leading-5">
                {drafts.length}
              </span>
            ) : null}
          </Link>
          {isAdmin ? (
            <Link
              href={moderationHref}
              className={cn(
                "flex items-center gap-1.5 rounded-md px-2 py-1 text-[15px] transition-colors",
                moderationActive
                  ? "bg-[#1164A3] font-medium text-white"
                  : "text-white/90 hover:bg-white/10",
              )}
            >
              <ShieldAlert
                className={cn(
                  "size-4 shrink-0",
                  moderationActive ? "text-white" : "text-white/60",
                )}
              />
              <span className="truncate">Moderation</span>
            </Link>
          ) : null}
        </nav>

        <div className="mb-1 flex items-center justify-between px-1">
          <div className="flex min-w-0 items-center">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-6 shrink-0 text-white/70 hover:bg-white/10 hover:text-white"
              onClick={toggleChannels}
              aria-expanded={showChannels}
              aria-label={showChannels ? "Hide channels" : "Show channels"}
            >
              <ChevronDown
                className={cn(
                  "size-4 transition-transform",
                  !showChannels && "-rotate-90",
                )}
              />
            </Button>
            <span className="text-xs font-medium uppercase tracking-wide text-white/60">
              Channels
            </span>
          </div>
          {isAdmin && (
            <Hint description="Create a new channel" side="top">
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
            </Hint>
          )}
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto">
          <nav className={cn("space-y-0.5", !showChannels && "hidden")}>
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
                        : "text-white/90 hover:bg-white/10",
                    )}
                  >
                    <Hash
                      className={cn(
                        "size-4 shrink-0",
                        isActive ? "text-white" : "text-white/60",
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

          <div>
            <div className="mb-1 flex items-center justify-between px-1">
              <div className="flex min-w-0 items-center">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-6 shrink-0 text-white/70 hover:bg-white/10 hover:text-white"
                  onClick={toggleMembers}
                  aria-expanded={showMembers}
                  aria-label={
                    showMembers
                      ? "Hide direct messages"
                      : "Show direct messages"
                  }
                >
                  <ChevronDown
                    className={cn(
                      "size-4 transition-transform",
                      !showMembers && "-rotate-90",
                    )}
                  />
                </Button>
                <span className="text-xs font-medium uppercase tracking-wide text-white/60">
                  Direct Messages
                </span>
              </div>
              <Hint description="Add a member" side="top">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-6 text-white/70 hover:bg-white/10 hover:text-white"
                  onClick={() => setInviteOpen(true)}
                  aria-label="Add a member"
                >
                  <Plus className="size-4" />
                </Button>
              </Hint>
            </div>

            <nav className={cn("space-y-0.5", !showMembers && "hidden")}>
              {membersLoading ? (
                <div className="flex justify-center py-6">
                  <Loader2 className="size-5 animate-spin text-white/50" />
                </div>
              ) : sortedMembers.length ? (
                sortedMembers.map((member) => {
                  const name = memberDisplayName(member.user.name);
                  const isYou =
                    currentMember?._id === member._id ||
                    member.user.externalId === user?.id;
                  const imageUrl = isYou
                    ? user?.imageUrl || member.user.imageUrl
                    : member.user.imageUrl;
                  const isActive = memberId === member._id;

                  return (
                    <Link
                      key={member._id}
                      href={`/workspace/${workspaceId}/member/${member._id}`}
                      className={cn(
                        "flex items-center gap-1.5 rounded-md px-2 py-1 text-[15px] transition-colors",
                        isActive
                          ? "bg-[#1164A3] font-medium text-white"
                          : "text-white/90 hover:bg-white/10",
                      )}
                    >
                      <Avatar className="size-5 shrink-0">
                        <AvatarImage src={imageUrl} alt={name} />
                        <AvatarFallback className="bg-sky-500 text-[10px] font-medium text-white">
                          {name.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <span className="truncate">
                        {name}
                        {isYou ? " (you)" : ""}
                      </span>
                    </Link>
                  );
                })
              ) : (
                <p className="px-2 py-4 text-center text-xs text-white/50">
                  No members yet.
                </p>
              )}
            </nav>
          </div>
        </div>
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
