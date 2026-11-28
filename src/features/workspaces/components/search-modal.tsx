"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Hash, MessagesSquare, Users } from "lucide-react";

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import { DialogTitle } from "@/components/ui/dialog";
import { useWorkspaceId } from "@/hooks/use-workspace-id";
import { useGetWorkspace } from "@/features/workspaces/api/use-get-workspace-by-id";
import { useSearchModal } from "@/features/workspaces/store/use-search-modal";

export const SearchModal = () => {
  const router = useRouter();
  const workspaceId = useWorkspaceId();
  const [open, setOpen] = useSearchModal();
  const { data: workspace } = useGetWorkspace({ id: workspaceId });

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

  const handleClose = () => setOpen(false);

  const goToMembers = () => {
    handleClose();
    router.push(`/workspace/${workspaceId}/members`);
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
        <CommandEmpty>No results found.</CommandEmpty>
        <CommandGroup heading="Navigation">
          <CommandItem onSelect={goToMembers}>
            <Users />
            <span>Members</span>
            <CommandShortcut>People</CommandShortcut>
          </CommandItem>
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Coming soon">
          <CommandItem disabled>
            <Hash />
            <span>Channels</span>
          </CommandItem>
          <CommandItem disabled>
            <MessagesSquare />
            <span>Messages</span>
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
};
