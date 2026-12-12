"use client";

import { useConvexAuth, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";

interface UseGetWorkspaceByIdProps {
  id: Id<"workspaces">;
}

export const useGetWorkspace = ({ id }: UseGetWorkspaceByIdProps) => {
  const { isAuthenticated } = useConvexAuth();
  const data = useQuery(
    api.workspaces.getByID,
    isAuthenticated ? { id } : "skip",
  );
  const isLoading = data === undefined;

  return {
    data,
    isLoading,
  };
};
