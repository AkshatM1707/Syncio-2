"use client";

import { Sidebar } from "./sidebar";
import { Toolbar } from "./toolbar";
import { ChannelSidebar } from "./channel-sidebar";
import { SearchModal } from "@/features/workspaces/components/search-modal";
import { WorkspaceInfoModal } from "@/features/workspaces/components/workspace-info-modal";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";

interface WorkspaceIdLayoutProps {
  children: React.ReactNode;
}

const WorkspaceIdLayout = ({ children }: WorkspaceIdLayoutProps) => {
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
            defaultSize={22}
            minSize={16}
            maxSize={40}
            className="min-w-[200px]"
          >
            <ChannelSidebar />
          </ResizablePanel>
          <ResizableHandle withHandle className="bg-[#3F1543] w-px border-l border-white/10" />
          <ResizablePanel id="main" defaultSize={78} minSize={40}>
            <div className="h-full min-w-0 bg-white">{children}</div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
      <SearchModal />
      <WorkspaceInfoModal />
    </div>
  );
};

export default WorkspaceIdLayout;
