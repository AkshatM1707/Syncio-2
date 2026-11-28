"use client";

import { useConvexAuth, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";

export const useGetWorkspaces = () => {
  const { isAuthenticated } = useConvexAuth();
  const data = useQuery(api.workspaces.get, isAuthenticated ? {} : "skip");
  const isLoading = data === undefined;

  return {
    data,
    isLoading,
  };
};
