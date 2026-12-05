"use client";

import { Home, MessagesSquare, Bell } from "lucide-react";
import { UserButton } from "@clerk/nextjs";
import { WorkspaceSwitcher } from "./workspace-switcher";
import { SidebarButton } from "./sidebar-button";

export const Sidebar = () => {
  return (
    <aside className="w-[70px] h-full bg-[#481349] flex flex-col gap-y-4 items-center pt-[9px] pb-4">
      <div className="mb-4 flex items-center justify-center">
        <WorkspaceSwitcher />
      </div>

      <SidebarButton icon={Home} label="Home" isActive />
      <SidebarButton icon={MessagesSquare} label="DMs" />
      <SidebarButton icon={Bell} label="Activity" />

      <div className="flex flex-col items-center justify-center gap-y-1 mt-auto pb-4">
        <UserButton />
      </div>
    </aside>
  );
};
