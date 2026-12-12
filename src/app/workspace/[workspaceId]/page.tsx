"use client";

import { useEffect } from "react";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

import { useGetChannels } from "@/features/channels/api/use-get-channels";
import { useWorkspaceId } from "@/hooks/use-workspace-id";

const WorkspaceIdPage = () => {
  const router = useRouter();
  const workspaceId = useWorkspaceId();
  const { data: channels, isLoading } = useGetChannels({ workspaceId });

  const general =
    channels?.find((c) => c.name.toLowerCase() === "general") ?? channels?.[0];

  useEffect(() => {
    if (isLoading || !general) return;
    router.replace(`/workspace/${workspaceId}/channel/${general._id}`);
  }, [isLoading, general, router, workspaceId]);

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!general) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <p className="text-sm text-muted-foreground">
          Create a channel from the sidebar to get started.
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full items-center justify-center">
      <Loader2 className="size-6 animate-spin text-muted-foreground" />
    </div>
  );
};

export default WorkspaceIdPage;
