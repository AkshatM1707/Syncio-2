"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { useChannelId } from "@/hooks/use-channel-id";
import { useGetChannel } from "@/features/channels/api/use-get-channel";
import { Id } from "../../../../../../convex/_generated/dataModel";

import { ChannelHeader } from "./header";
import { ChatInput } from "./chat-input";
import { MessageList } from "./message-list";
import { Profile } from "./profile";
import { Thread } from "./thread";

const ChannelPage = () => {
  const channelId = useChannelId();
  const { data: channel, isLoading } = useGetChannel({ channelId });
  const [parentMessageId, setParentMessageId] = useState<Id<"messages"> | null>(null);
  const [profileMemberId, setProfileMemberId] = useState<Id<"members"> | null>(null);

  useEffect(() => {
    setParentMessageId(null);
    setProfileMemberId(null);
  }, [channelId]);

  const openThread = (messageId: Id<"messages">) => {
    setProfileMemberId(null);
    setParentMessageId(messageId);
  };

  const openProfile = (memberId: Id<"members">) => {
    setParentMessageId(null);
    setProfileMemberId(memberId);
  };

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
    <div className="flex h-full min-h-0">
      <div className="flex h-full min-w-0 flex-1 flex-col">
        <ChannelHeader name={channel.name} />
        <MessageList
          channelId={channelId}
          channelName={channel.name}
          channelCreatedAt={channel._creationTime}
          onOpenThread={openThread}
          onOpenProfile={openProfile}
        />
        <ChatInput placeholder={`Message #${channel.name}`} />
      </div>
      {parentMessageId ? (
        <Thread
          messageId={parentMessageId}
          onClose={() => setParentMessageId(null)}
          onOpenProfile={openProfile}
        />
      ) : profileMemberId ? (
        <Profile
          memberId={profileMemberId}
          onClose={() => setProfileMemberId(null)}
        />
      ) : null}
    </div>
  );
};

export default ChannelPage;