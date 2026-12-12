"use client";

import { useConvexAuth, useQuery } from "convex/react";

import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";

interface UseGetThreadsProps {
  workspaceId: Id<"workspaces">;
}

export const useGetThreads = ({ workspaceId }: UseGetThreadsProps) => {
  const { isAuthenticated } = useConvexAuth();
  const data = useQuery(
    api.messages.listThreads,
    isAuthenticated ? { workspaceId } : "skip",
  );
  const isLoading = data === undefined;

  return { data, isLoading };
};
