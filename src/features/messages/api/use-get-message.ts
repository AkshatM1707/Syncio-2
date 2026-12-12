"use client";

import { useConvexAuth, useQuery } from "convex/react";

import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";

interface UseGetMessageProps {
  id: Id<"messages"> | null;
}

export const useGetMessage = ({ id }: UseGetMessageProps) => {
  const { isAuthenticated } = useConvexAuth();
  const data = useQuery(
    api.messages.getOne,
    isAuthenticated && id ? { id } : "skip",
  );
  const isLoading = id !== null && data === undefined;

  return { data, isLoading };
};
