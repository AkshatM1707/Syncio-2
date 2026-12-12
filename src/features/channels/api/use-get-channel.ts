"use client";

import { useConvexAuth, useQuery } from "convex/react";

import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";

interface UseGetChannelProps {
  channelId: Id<"channels"> | undefined;
}

export const useGetChannel = ({ channelId }: UseGetChannelProps) => {
  const { isAuthenticated } = useConvexAuth();
  const data = useQuery(
    api.channels.getById,
    isAuthenticated && channelId ? { id: channelId } : "skip",
  );
  const isLoading = channelId !== undefined && data === undefined;

  return { data, isLoading };
};
