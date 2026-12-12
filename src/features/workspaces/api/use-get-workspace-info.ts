"use client";

import { useConvexAuth, useQuery } from "convex/react";

import { api } from "../../../../convex/_generated/api";

interface UseGetWorkspaceInfoProps {
  workspaceId: string;
}

export const useGetWorkspaceInfo = ({
  workspaceId,
}: UseGetWorkspaceInfoProps) => {
  const { isAuthenticated } = useConvexAuth();
  const id = workspaceId.trim();
  const data = useQuery(
    api.workspaces.getInfo,
    isAuthenticated && id ? { workspaceId: id } : "skip",
  );
  const isLoading = isAuthenticated && id ? data === undefined : false;

  return {
    data,
    isLoading,
  };
};
