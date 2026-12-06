"use client";

import { Loader2 } from "lucide-react";

import { useChannelId } from "@/hooks/use-channel-id";
import { useGetChannel } from "@/features/channels/api/use-get-channel";

import { ChannelHeader } from "./header";
import { ChatInput } from "./chat-input";

const ChannelPage = () => {
  const channelId = useChannelId();
  const { data: channel, isLoading } = useGetChannel({ channelId });

  if (isLoading || !channelId) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!channel) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <p className="text-sm text-muted-foreground">Channel not found.</p>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <ChannelHeader name={channel.name} />
      <div className="min-h-0 flex-1 overflow-y-auto p-6">
        <p className="text-sm text-muted-foreground">
          Messages in <span className="font-medium text-foreground">#{channel.name}</span>{" "}
          will appear here.
        </p>
      </div>
      <ChatInput placeholder={`Message #${channel.name}`} />
    </div>
  );
};

export default ChannelPage;