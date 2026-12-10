"use client";

import { useConvexAuth, useQuery } from "convex/react";

import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";

interface UseGetMessagesProps {
  channelId: Id<"channels"> | undefined;
}

export const useGetMessages = ({ channelId }: UseGetMessagesProps) => {
  const { isAuthenticated } = useConvexAuth();
  const data = useQuery(
    api.messages.list,
    isAuthenticated && channelId ? { channelId } : "skip"
  );
  const isLoading = channelId !== undefined && data === undefined;

  return { data, isLoading };
};
