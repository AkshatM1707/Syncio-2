"use client";

import { Info, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useWorkspaceId } from "@/hooks/use-workspace-id";
import { useGetWorkspace } from "@/features/workspaces/api/use-get-workspace-by-id";
import { useSearchModal } from "@/features/workspaces/store/use-search-modal";
import { useWorkspaceInfoModal } from "@/features/workspaces/store/use-workspace-info-modal";

export const Toolbar = () => {
  const workspaceId = useWorkspaceId();
  const { data: workspace, isLoading } = useGetWorkspace({ id: workspaceId });
  const [, setSearchOpen] = useSearchModal();
  const [, setInfoOpen] = useWorkspaceInfoModal();

  const searchLabel = isLoading
    ? "Search workspace"
    : `Search ${workspace?.name ?? "workspace"}`;

  return (
    <nav className="bg-[#481349] flex items-center justify-between h-10 p-1.5 border-b border-white/20">
      <div className="flex-1" />
      <div className="min-w-[280px] max-w-[642px] grow-[2] shrink">
        <Button
          type="button"
          size="sm"
          className="bg-accent/25 hover:bg-accent/30 w-full justify-start h-7 px-2 text-white/80 hover:text-white transition-colors"
          onClick={() => setSearchOpen(true)}
          aria-label={searchLabel}
        >
          <Search className="w-4 h-4 mr-2 shrink-0" />
          <span className="text-xs truncate">{searchLabel}</span>
          <kbd className="ml-auto pointer-events-none hidden h-5 select-none items-center gap-1 rounded border border-white/20 bg-white/10 px-1.5 font-mono text-[10px] font-medium text-white/70 sm:inline-flex">
            <span className="text-xs">⌘</span>K
          </kbd>
        </Button>
      </div>
      <div className="ml-auto flex-1 flex items-center justify-end">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="text-white/80 hover:bg-white/20 hover:text-white"
          onClick={() => setInfoOpen(true)}
          aria-label="Workspace information"
        >
          <Info className="w-5 h-5" />
        </Button>
      </div>
    </nav>
  );
};
