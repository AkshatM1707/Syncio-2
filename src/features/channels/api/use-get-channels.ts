"use client";

import { useConvexAuth, useQuery } from "convex/react";

import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";

interface UseGetChannelsProps {
  workspaceId: Id<"workspaces">;
}

export const useGetChannels = ({ workspaceId }: UseGetChannelsProps) => {
  const { isAuthenticated } = useConvexAuth();
  const data = useQuery(
    api.channels.get,
    isAuthenticated ? { workspaceId } : "skip",
  );
  const isLoading = data === undefined;

  return { data, isLoading };
};
