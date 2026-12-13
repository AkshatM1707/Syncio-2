"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useConvexAuth, useQuery } from "convex/react";

import { Sidebar } from "./sidebar";
import { Toolbar } from "./toolbar";
import { ChannelSidebar } from "./channel-sidebar";
import { SearchModal } from "@/features/workspaces/components/search-modal";
import { WorkspaceInfoModal } from "@/features/workspaces/components/workspace-info-modal";
import { ModerationNotice } from "./moderation-notice";
import { useWorkspaceId } from "@/hooks/use-workspace-id";
import { api } from "../../../../convex/_generated/api";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";

interface WorkspaceIdLayoutProps {
  children: React.ReactNode;
}

const WorkspaceIdLayout = ({ children }: WorkspaceIdLayoutProps) => {
  const router = useRouter();
  const workspaceId = useWorkspaceId();
  const { isAuthenticated, isLoading: authLoading } = useConvexAuth();
  const currentMember = useQuery(
    api.members.getCurrent,
    isAuthenticated ? { workspaceId } : "skip",
  );

  useEffect(() => {
    if (authLoading || !isAuthenticated || currentMember === undefined) return;
    if (currentMember === null) {
      router.replace("/");
    }
  }, [authLoading, currentMember, isAuthenticated, router]);

  return (
    <div className="h-full">
      <Toolbar />
      <div className="flex h-[calc(100vh-40px)]">
        <Sidebar />
        <ResizablePanelGroup
          id="syncio-channel-sidebar"
          orientation="horizontal"
          className="min-w-0 flex-1"
        >
          <ResizablePanel
            id="channel-sidebar"
            defaultSize={280}
            minSize={200}
            maxSize={520}
            groupResizeBehavior="preserve-pixel-size"
          >
            <ChannelSidebar />
          </ResizablePanel>
          <ResizableHandle
            withHandle
            className="w-1.5 bg-[#3F1543] hover:bg-white/25 transition-colors"
          />
          <ResizablePanel id="main" minSize={400}>
            <div className="h-full min-w-0 bg-white">{children}</div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
      <SearchModal />
      <WorkspaceInfoModal />
      <ModerationNotice />
    </div>
  );
};

export default WorkspaceIdLayout;
