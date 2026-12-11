"use client";

import { useLayoutEffect, useRef } from "react";
import { Loader2 } from "lucide-react";

import { useGetMessages } from "@/features/messages/api/use-get-messages";
import { useCurrentMember } from "@/features/members/api/use-current-member";
import { useWorkspaceId } from "@/hooks/use-workspace-id";
import { Id } from "../../../../../../convex/_generated/dataModel";

import { Message } from "./message";

const COMPACT_WINDOW_MS = 5 * 60 * 1000;

interface MessageListProps {
  channelId: Id<"channels">;
  channelName: string;
  channelCreatedAt: number;
  onOpenThread: (messageId: Id<"messages">) => void;
}

function isSameDay(left: number, right: number) {
  const a = new Date(left);
  const b = new Date(right);
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatDay(timestamp: number) {
  const date = new Date(timestamp);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (isSameDay(timestamp, today.getTime())) return "Today";
  if (isSameDay(timestamp, yesterday.getTime())) return "Yesterday";

  return date.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

function formatCreatedOn(timestamp: number) {
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function ChannelHero({
  channelName,
  createdAt,
}: {
  channelName: string;
  createdAt: number;
}) {
  return (
    <div className="px-2 pb-3">
      <h2 className="text-2xl font-bold text-[#1d1c1d]">#{channelName}</h2>
      <p className="mt-1 text-sm text-[#616061]">
        This channel was created on{" "}
        <span className="font-bold text-[#1d1c1d]">{formatCreatedOn(createdAt)}</span>
        . This is the beginning of the{" "}
        <span className="font-bold text-[#1d1c1d]">#{channelName}</span> channel.
      </p>
    </div>
  );
}

export const MessageList = ({
  channelId,
  channelName,
  channelCreatedAt,
  onOpenThread,
}: MessageListProps) => {
  const workspaceId = useWorkspaceId();
  const { data: messages, isLoading } = useGetMessages({ channelId });
  const { data: currentMember } = useCurrentMember({ workspaceId });
  const containerRef = useRef<HTMLDivElement>(null);
  const stickToBottomRef = useRef(true);
  const previousCountRef = useRef(0);

  useLayoutEffect(() => {
    const container = containerRef.current;
    const count = messages?.length ?? 0;
    if (!container) return;

    const grew = count > previousCountRef.current;
    const latest = messages?.[count - 1];
    const sentByMe =
      grew && currentMember !== undefined && latest?.memberId === currentMember?._id;

    if (stickToBottomRef.current || sentByMe || previousCountRef.current === 0) {
      container.scrollTop = container.scrollHeight;
    }

    previousCountRef.current = count;
  }, [messages, currentMember]);

  const handleScroll = () => {
    const container = containerRef.current;
    if (!container) return;
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    stickToBottomRef.current = distanceFromBottom < 80;
  };

  if (isLoading) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const items = messages ?? [];

  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      className="min-h-0 flex-1 overflow-y-auto px-5 py-4"
    >
      {items.length === 0 ? (
        <div className="flex h-full items-end pb-2">
          <ChannelHero channelName={channelName} createdAt={channelCreatedAt} />
        </div>
      ) : (
        <div className="flex flex-col">
          <ChannelHero channelName={channelName} createdAt={channelCreatedAt} />
          {items.map((message, index) => {
            const previous = items[index - 1];
            const showDay =
              !previous || !isSameDay(previous._creationTime, message._creationTime);
            const compact =
              !!previous &&
              !showDay &&
              previous.memberId === message.memberId &&
              message._creationTime - previous._creationTime < COMPACT_WINDOW_MS;
            return (
              <div key={message._id}>
                {showDay ? (
                  <div className="relative my-3 flex items-center">
                    <div className="h-px flex-1 bg-[#e8e8e8]" />
                    <span className="mx-3 text-xs font-semibold text-[#616061]">
                      {formatDay(message._creationTime)}
                    </span>
                    <div className="h-px flex-1 bg-[#e8e8e8]" />
                  </div>
                ) : null}
                <Message
                  message={message}
                  compact={compact}
                  isAuthor={!!currentMember && message.memberId === currentMember._id}
                  currentMemberId={currentMember?._id}
                  onThread={onOpenThread}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
