"use client";

import { useConvexAuth, usePaginatedQuery } from "convex/react";

import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";

export const MESSAGE_BATCH_SIZE = 6;

interface UseGetMessagesProps {
  channelId: Id<"channels"> | undefined;
}

export const useGetMessages = ({ channelId }: UseGetMessagesProps) => {
  const { isAuthenticated } = useConvexAuth();
  const { results, status, loadMore } = usePaginatedQuery(
    api.messages.list,
    isAuthenticated && channelId ? { channelId } : "skip",
    { initialNumItems: MESSAGE_BATCH_SIZE }
  );

  return { results, status, loadMore };
};
