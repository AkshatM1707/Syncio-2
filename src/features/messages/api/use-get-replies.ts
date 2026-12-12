"use client";

import { useConvexAuth, useQuery } from "convex/react";

import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";

interface UseGetRepliesProps {
  parentMessageId: Id<"messages"> | null;
}

export const useGetReplies = ({ parentMessageId }: UseGetRepliesProps) => {
  const { isAuthenticated } = useConvexAuth();
  const data = useQuery(
    api.messages.listReplies,
    isAuthenticated && parentMessageId ? { parentMessageId } : "skip",
  );
  const isLoading = parentMessageId !== null && data === undefined;

  return { data, isLoading };
};
