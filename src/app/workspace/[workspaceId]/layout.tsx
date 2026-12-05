"use client";

import { Sidebar } from "./sidebar";
import { Toolbar } from "./toolbar";
import { ChannelSidebar } from "./channel-sidebar";
import { SearchModal } from "@/features/workspaces/components/search-modal";
import { WorkspaceInfoModal } from "@/features/workspaces/components/workspace-info-modal";
import { PreferencesModal } from "@/features/workspaces/components/preferences-modal";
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
            defaultSize={280}
            minSize={200}
            maxSize={520}
            groupResizeBehavior="preserve-pixel-size"
          >
            <ChannelSidebar />
          </ResizablePanel>
          <ResizableHandle withHandle className="w-1.5 bg-[#3F1543] hover:bg-white/25 transition-colors" />
          <ResizablePanel id="main" minSize={400}>
            <div className="h-full min-w-0 bg-white">{children}</div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
      <SearchModal />
      <WorkspaceInfoModal />
      <PreferencesModal />
    </div>
  );
};

export default WorkspaceIdLayout;
