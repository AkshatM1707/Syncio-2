"use client";

import { useLayoutEffect, useRef } from "react";
import { Loader2 } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  MESSAGE_BATCH_SIZE,
  useGetMessages,
} from "@/features/messages/api/use-get-messages";
import { useCurrentMember } from "@/features/members/api/use-current-member";
import { useWorkspaceId } from "@/hooks/use-workspace-id";
import { Id } from "../../../../../../convex/_generated/dataModel";

import { Message } from "./message";

const COMPACT_WINDOW_MS = 5 * 60 * 1000;

interface MessageListProps {
  channelId?: Id<"channels">;
  conversationId?: Id<"conversations">;
  channelName: string;
  channelCreatedAt: number;
  memberImageUrl?: string;
  onOpenThread: (messageId: Id<"messages">) => void;
  onOpenProfile: (memberId: Id<"members">) => void;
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
        <span className="font-bold text-[#1d1c1d]">
          {formatCreatedOn(createdAt)}
        </span>
        . This is the beginning of the{" "}
        <span className="font-bold text-[#1d1c1d]">#{channelName}</span>{" "}
        channel.
      </p>
    </div>
  );
}

function ConversationHero({
  name,
  imageUrl,
}: {
  name: string;
  imageUrl?: string;
}) {
  return (
    <div className="px-2 pb-3">
      <Avatar className="mb-2 size-16">
        <AvatarImage src={imageUrl} alt={name} />
        <AvatarFallback className="bg-sky-500 text-2xl font-medium text-white">
          {name.charAt(0).toUpperCase()}
        </AvatarFallback>
      </Avatar>
      <h2 className="text-2xl font-bold text-[#1d1c1d]">{name}</h2>
      <p className="mt-1 text-sm text-[#616061]">
        This conversation is just between you and{" "}
        <span className="font-bold text-[#1d1c1d]">{name}</span>.
      </p>
    </div>
  );
}

export const MessageList = ({
  channelId,
  conversationId,
  channelName,
  channelCreatedAt,
  memberImageUrl,
  onOpenThread,
  onOpenProfile,
}: MessageListProps) => {
  const workspaceId = useWorkspaceId();
  const { results, status, loadMore } = useGetMessages({
    channelId,
    conversationId,
  });
  const { data: currentMember } = useCurrentMember({ workspaceId });
  const scopeId = conversationId ?? channelId;
  const containerRef = useRef<HTMLDivElement>(null);
  const stickToBottomRef = useRef(true);
  const channelIdRef = useRef(scopeId);
  const previousOldestIdRef = useRef<string | undefined>(undefined);
  const previousNewestIdRef = useRef<string | undefined>(undefined);
  const previousStatusRef = useRef(status);
  const previousScrollHeightRef = useRef(0);

  const items = [...results].reverse();
  const reachedBeginning = status === "Exhausted";

  useLayoutEffect(() => {
    if (channelIdRef.current !== scopeId) {
      channelIdRef.current = scopeId;
      stickToBottomRef.current = true;
      previousOldestIdRef.current = undefined;
      previousNewestIdRef.current = undefined;
      previousScrollHeightRef.current = 0;
    }

    const container = containerRef.current;
    if (!container) return;

    const oldestId = results.at(-1)?._id;
    const newest = results[0];
    const oldestChanged =
      previousOldestIdRef.current !== undefined &&
      oldestId !== previousOldestIdRef.current;
    const newestChanged =
      previousNewestIdRef.current !== undefined &&
      newest?._id !== previousNewestIdRef.current;
    const reachedStart =
      status === "Exhausted" && previousStatusRef.current !== "Exhausted";
    const sentByMe =
      newestChanged &&
      currentMember !== undefined &&
      newest?.memberId === currentMember?._id;
    const heightDelta =
      container.scrollHeight - previousScrollHeightRef.current;

    if (
      !stickToBottomRef.current &&
      previousNewestIdRef.current !== undefined &&
      (oldestChanged || reachedStart)
    ) {
      container.scrollTop += heightDelta;
    } else if (
      stickToBottomRef.current ||
      sentByMe ||
      previousNewestIdRef.current === undefined
    ) {
      container.scrollTop = container.scrollHeight;
    }

    previousOldestIdRef.current = oldestId;
    previousNewestIdRef.current = newest?._id;
    previousStatusRef.current = status;
    previousScrollHeightRef.current = container.scrollHeight;

    const fitsOnScreen = container.scrollHeight <= container.clientHeight + 8;
    const nearTop = container.scrollTop < 80;
    if (
      status === "CanLoadMore" &&
      (fitsOnScreen || (nearTop && !stickToBottomRef.current))
    ) {
      loadMore(MESSAGE_BATCH_SIZE);
    }
  }, [currentMember, loadMore, results, scopeId, status]);

  const handleScroll = () => {
    const container = containerRef.current;
    if (!container) return;
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    stickToBottomRef.current = distanceFromBottom < 80;

    if (
      container.scrollTop < 80 &&
      status === "CanLoadMore" &&
      !stickToBottomRef.current
    ) {
      loadMore(MESSAGE_BATCH_SIZE);
    }
  };

  if (status === "LoadingFirstPage") {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      className="min-h-0 flex-1 overflow-y-auto overflow-anchor-none px-5 py-4"
    >
      {items.length === 0 ? (
        <div className="flex h-full items-end pb-2">
          {conversationId ? (
            <ConversationHero name={channelName} imageUrl={memberImageUrl} />
          ) : (
            <ChannelHero
              channelName={channelName}
              createdAt={channelCreatedAt}
            />
          )}
        </div>
      ) : (
        <div className="relative flex flex-col">
          {status === "LoadingMore" ? (
            <div className="pointer-events-none absolute inset-x-0 top-2 z-10 flex justify-center">
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            </div>
          ) : null}
          {reachedBeginning ? (
            conversationId ? (
              <ConversationHero name={channelName} imageUrl={memberImageUrl} />
            ) : (
              <ChannelHero
                channelName={channelName}
                createdAt={channelCreatedAt}
              />
            )
          ) : null}
          {items.map((message, index) => {
            const previous = items[index - 1];
            const showDay =
              !previous ||
              !isSameDay(previous._creationTime, message._creationTime);
            const compact =
              !!previous &&
              !showDay &&
              previous.memberId === message.memberId &&
              message._creationTime - previous._creationTime <
                COMPACT_WINDOW_MS;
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
                  isAuthor={
                    !!currentMember && message.memberId === currentMember._id
                  }
                  currentMemberId={currentMember?._id}
                  onThread={onOpenThread}
                  onOpenProfile={onOpenProfile}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
