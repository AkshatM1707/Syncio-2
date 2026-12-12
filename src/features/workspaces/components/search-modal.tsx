"use client";

import { useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { Hash, Loader2, Users } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command";
import { DialogTitle } from "@/components/ui/dialog";
import { memberDisplayName } from "@/features/auth/lib/profile";
import { useGetChannels } from "@/features/channels/api/use-get-channels";
import { useCurrentMember } from "@/features/members/api/use-current-member";
import { useGetMembers } from "@/features/members/api/use-get-members";
import { useGetWorkspace } from "@/features/workspaces/api/use-get-workspace-by-id";
import { useSearchModal } from "@/features/workspaces/store/use-search-modal";
import { useWorkspaceId } from "@/hooks/use-workspace-id";

export const SearchModal = () => {
  const router = useRouter();
  const workspaceId = useWorkspaceId();
  const { user } = useUser();
  const [open, setOpen] = useSearchModal();
  const { data: workspace } = useGetWorkspace({ id: workspaceId });
  const { data: channels, isLoading: channelsLoading } = useGetChannels({
    workspaceId,
  });
  const { data: members, isLoading: membersLoading } = useGetMembers({
    workspaceId,
  });
  const { data: currentMember } = useCurrentMember({ workspaceId });

  const isLoading = channelsLoading || membersLoading;

  const sortedChannels = useMemo(
    () =>
      [...(channels ?? [])].sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
      ),
    [channels],
  );

  const sortedMembers = useMemo(
    () =>
      [...(members ?? [])].sort((a, b) =>
        memberDisplayName(a.user.name).localeCompare(
          memberDisplayName(b.user.name),
          undefined,
          { sensitivity: "base" },
        ),
      ),
    [members],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((current) => !current);
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [setOpen]);

  const goTo = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <DialogTitle className="sr-only">
        Search {workspace?.name ?? "workspace"}
      </DialogTitle>
      <CommandInput
        placeholder={`Search ${workspace?.name ?? "workspace"}...`}
      />
      <CommandList>
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            Loading channels and members
          </div>
        ) : (
          <>
            <CommandEmpty>No results found.</CommandEmpty>
            {sortedChannels.length > 0 && (
              <CommandGroup heading="Channels">
                {sortedChannels.map((channel) => (
                  <CommandItem
                    key={channel._id}
                    value={channel._id}
                    keywords={[channel.name]}
                    onSelect={() =>
                      goTo(`/workspace/${workspaceId}/channel/${channel._id}`)
                    }
                  >
                    <Hash />
                    <span className="truncate">{channel.name}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {sortedMembers.length > 0 && (
              <CommandGroup heading="Members">
                {sortedMembers.map((member) => {
                  const name = memberDisplayName(member.user.name);
                  const isYou =
                    currentMember?._id === member._id ||
                    member.user.externalId === user?.id;
                  const imageUrl = isYou
                    ? user?.imageUrl || member.user.imageUrl
                    : member.user.imageUrl;
                  const email = member.user.email ?? "";
                  const label = isYou ? `${name} (you)` : name;

                  return (
                    <CommandItem
                      key={member._id}
                      value={member._id}
                      keywords={[name, email, isYou ? "you" : ""].filter(
                        Boolean,
                      )}
                      onSelect={() =>
                        goTo(`/workspace/${workspaceId}/member/${member._id}`)
                      }
                    >
                      <Avatar className="size-5">
                        <AvatarImage src={imageUrl} alt="" />
                        <AvatarFallback className="bg-sky-500 text-[10px] font-medium text-white">
                          {name.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <span className="min-w-0 flex-1 truncate">{label}</span>
                      {email ? (
                        <span className="max-w-[45%] truncate text-xs text-muted-foreground">
                          {email}
                        </span>
                      ) : null}
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            )}
            <CommandGroup heading="Navigation">
              <CommandItem
                value="members-directory"
                keywords={["members", "people", "directory"]}
                onSelect={() => goTo(`/workspace/${workspaceId}/members`)}
              >
                <Users />
                <span>Members</span>
                <CommandShortcut>People</CommandShortcut>
              </CommandItem>
            </CommandGroup>
          </>
        )}
      </CommandList>
    </CommandDialog>
  );
};
