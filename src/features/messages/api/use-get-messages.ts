"use client";

import { useConvexAuth, usePaginatedQuery } from "convex/react";

import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";

export const MESSAGE_BATCH_SIZE = 6;

interface UseGetMessagesProps {
  channelId?: Id<"channels">;
  conversationId?: Id<"conversations">;
}

export const useGetMessages = ({
  channelId,
  conversationId,
}: UseGetMessagesProps) => {
  const { isAuthenticated } = useConvexAuth();
  const channel = usePaginatedQuery(
    api.messages.list,
    isAuthenticated && channelId ? { channelId } : "skip",
    { initialNumItems: MESSAGE_BATCH_SIZE },
  );
  const conversation = usePaginatedQuery(
    api.messages.listByConversation,
    isAuthenticated && conversationId ? { conversationId } : "skip",
    { initialNumItems: MESSAGE_BATCH_SIZE },
  );

  return conversationId ? conversation : channel;
};
