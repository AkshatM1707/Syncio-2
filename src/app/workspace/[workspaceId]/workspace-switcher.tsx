"use client";

import { useWorkspaceId } from "@/hooks/use-workspace-id";
import { useGetWorkspace } from "@/features/workspaces/api/use-get-workspace-by-id";
import { useGetWorkspaces } from "@/features/workspaces/api/use-get-workspaces";
import { useCreateWorkspaceModal } from "@/features/workspaces/store/use-create-workspace-modal";
import { useWorkspaceInfoModal } from "@/features/workspaces/store/use-workspace-info-modal";
import { usePreferencesModal } from "@/features/workspaces/store/use-preferences-modal";
import { useCurrentMember } from "@/features/members/api/use-current-member";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { ChevronDown, Loader2, Plus, Settings, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";

interface WorkspaceSwitcherProps {
  variant?: "icon" | "header";
}

export const WorkspaceSwitcher = ({
  variant = "icon",
}: WorkspaceSwitcherProps) => {
  const router = useRouter();
  const workspaceId = useWorkspaceId();
  const [, setCreateOpen] = useCreateWorkspaceModal();
  const [, setInviteOpen] = useWorkspaceInfoModal();
  const [, setPreferencesOpen] = usePreferencesModal();

  const { data: workspace, isLoading: workspaceLoading } = useGetWorkspace({
    id: workspaceId,
  });
  const { data: workspaces } = useGetWorkspaces();
  const { data: currentMember } = useCurrentMember({ workspaceId });

  const filteredWorkspaces = workspaces?.filter((w) => w._id !== workspaceId);
  const isAdmin = currentMember?.role === "admin";

  if (variant === "header") {
    const title = workspaceLoading ? (
      <Loader2 className="size-4 animate-spin shrink-0" />
    ) : (
      <span className="truncate text-[15px] font-semibold leading-tight">
        {workspace?.name ?? "Workspace"}
      </span>
    );

    if (!isAdmin) {
      return (
        <span className="flex min-w-0 items-center px-1.5 py-1 text-white">
          {title}
        </span>
      );
    }

    return (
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
            onClick={() => setTimeout(() => setPreferencesOpen(true), 0)}
          >
            <Settings className="size-4" />
            Preferences
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button className="size-9 relative overflow-hidden bg-[#ABABAD] hover:bg-[#ABABAD]/80 text-slate-800 font-semibold text-lg rounded-lg flex items-center justify-center cursor-pointer transition-colors p-0 border-none outline-none">
          {workspaceLoading ? (
            <Loader2 className="size-5 animate-spin shrink-0" />
          ) : (
            workspace?.name?.charAt(0).toUpperCase() ?? "W"
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="bottom" align="start" className="w-64">
        <DropdownMenuItem
          onClick={() => router.push(`/workspace/${workspaceId}`)}
          className="cursor-pointer flex-col justify-start items-start capitalize font-semibold"
        >
          {workspace?.name}
          <span className="text-xs text-muted-foreground font-normal">
            Active workspace
          </span>
        </DropdownMenuItem>

        {filteredWorkspaces?.length ? (
          <>
            <DropdownMenuSeparator />
            {filteredWorkspaces.map((workspace) => (
              <DropdownMenuItem
                key={workspace._id}
                className="cursor-pointer capitalize overflow-hidden"
                onClick={() => router.push(`/workspace/${workspace._id}`)}
              >
                <div className="size-9 shrink-0 relative overflow-hidden bg-[#616061] text-white font-semibold text-lg rounded-lg flex items-center justify-center mr-2">
                  {workspace.name.charAt(0).toUpperCase()}
                </div>
                <p className="truncate">{workspace.name}</p>
              </DropdownMenuItem>
            ))}
          </>
        ) : null}

        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="cursor-pointer"
          onClick={() => setTimeout(() => setCreateOpen(true), 0)}
        >
          <div className="size-9 relative overflow-hidden bg-[#F2F2F2] text-slate-800 font-semibold text-lg rounded-lg flex items-center justify-center mr-2">
            <Plus className="size-5" />
          </div>
          Create a new workspace
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
