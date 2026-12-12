"use client";

import { Suspense, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { useChannelId } from "@/hooks/use-channel-id";
import { useThreadPanel } from "@/hooks/use-thread-panel";
import { useWorkspaceId } from "@/hooks/use-workspace-id";
import { useGetChannel } from "@/features/channels/api/use-get-channel";
import { Id } from "../../../../../../convex/_generated/dataModel";

import { ChannelHeader } from "./header";
import { ChatInput } from "./chat-input";
import { MessageList } from "./message-list";
import { Profile } from "./profile";
import { Thread } from "./thread";

const ChannelPage = () => {
  return (
    <Suspense
      fallback={
        <div className="flex h-full items-center justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <ChannelPageContent />
    </Suspense>
  );
};

const ChannelPageContent = () => {
  const channelId = useChannelId();
  const workspaceId = useWorkspaceId();
  const { data: channel, isLoading } = useGetChannel({ channelId });
  const { parentMessageId, openThread, closeThread } =
    useThreadPanel(channelId);
  const [profileMemberId, setProfileMemberId] = useState<Id<"members"> | null>(
    null,
  );

  useEffect(() => {
    setProfileMemberId(null);
  }, [channelId]);

  const handleOpenThread = (messageId: Id<"messages">) => {
    setProfileMemberId(null);
    openThread(messageId);
  };

  const openProfile = (memberId: Id<"members">) => {
    closeThread();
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
          onOpenThread={handleOpenThread}
          onOpenProfile={openProfile}
        />
        <ChatInput
          key={channelId}
          placeholder={`Message #${channel.name}`}
          draftKey={`channel:${workspaceId}:${channelId}`}
          draftLabel={`#${channel.name}`}
          draftHref={`/workspace/${workspaceId}/channel/${channelId}`}
        />
      </div>
      {parentMessageId ? (
        <Thread
          key={parentMessageId}
          messageId={parentMessageId}
          draftLabel={`Thread in #${channel.name}`}
          draftHref={`/workspace/${workspaceId}/channel/${channelId}?thread=${parentMessageId}`}
          onClose={closeThread}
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
