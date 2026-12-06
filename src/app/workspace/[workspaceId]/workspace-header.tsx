"use client";

import { useState } from "react";
import { ChevronDown, ListFilter, Loader2, Settings, SquarePen, UserPlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Hint } from "@/components/hint";
import { useWorkspaceId } from "@/hooks/use-workspace-id";
import { useGetWorkspace } from "@/features/workspaces/api/use-get-workspace-by-id";
import { useCurrentMember } from "@/features/members/api/use-current-member";
import { InviteModal } from "@/features/workspaces/components/invite-modal";
import { useInviteModal } from "@/features/workspaces/store/use-invite-modal";
import { PreferencesModal } from "./preferences-modal";

export const WorkspaceHeader = () => {
  const workspaceId = useWorkspaceId();
  const [inviteOpen, setInviteOpen] = useInviteModal();
  const [preferencesOpen, setPreferencesOpen] = useState(false);

  const { data: workspace, isLoading: workspaceLoading } = useGetWorkspace({
    id: workspaceId,
  });
  const { data: currentMember } = useCurrentMember({ workspaceId });
  const isAdmin = currentMember?.role === "admin";

  const title = workspaceLoading ? (
    <Loader2 className="size-4 shrink-0 animate-spin" />
  ) : (
    <span className="truncate text-[15px] font-semibold leading-tight">
      {workspace?.name ?? "Workspace"}
    </span>
  );

  return (
    <>
      <InviteModal open={inviteOpen} setOpen={setInviteOpen} />
      <PreferencesModal
        open={preferencesOpen}
        setOpen={setPreferencesOpen}
        initialValue={workspace?.name ?? ""}
      />
      <header className="flex h-[49px] w-full shrink-0 items-center gap-1.5 border-b border-white/10 px-3">
        <div className="min-w-0 flex-1">
          {isAdmin ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  className="h-auto min-w-0 max-w-full justify-start gap-1.5 px-1.5 py-1 text-white hover:bg-white/10 hover:text-white"
                  aria-label="Open workspace menu"
                >
                  {title}
                  <ChevronDown className="size-4 shrink-0 opacity-80" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="bottom" align="start" className="w-64">
                <DropdownMenuItem
                  className="cursor-pointer"
                  onClick={() => setTimeout(() => setInviteOpen(true), 0)}
                >
                  <UserPlus className="size-4 shrink-0" />
                  <span className="truncate">
                    Add new member to {workspace?.name}
                  </span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="cursor-pointer"
                  onClick={() =>
                    setTimeout(() => setPreferencesOpen(true), 0)
                  }
                >
                  <Settings className="size-4" />
                  Preferences
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <span className="flex min-w-0 items-center px-1.5 py-1 text-white">
              {title}
            </span>
          )}
        </div>
        <Hint description="Filter conversations">
          <button
            type="button"
            className="flex size-7 shrink-0 items-center justify-center rounded-md text-white/80 hover:bg-white/10 hover:text-white"
          >
            <ListFilter className="size-4" />
          </button>
        </Hint>
        <Hint description="New message">
          <button
            type="button"
            className="flex size-7 shrink-0 items-center justify-center rounded-md text-white/80 hover:bg-white/10 hover:text-white"
          >
            <SquarePen className="size-4" />
          </button>
        </Hint>
      </header>
    </>
  );
};
