"use client";

import { useLayoutEffect, useRef } from "react";
import { Loader2 } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useGetMessages } from "@/features/messages/api/use-get-messages";
import { useCurrentMember } from "@/features/members/api/use-current-member";
import { useWorkspaceId } from "@/hooks/use-workspace-id";
import { Id } from "../../../../../../convex/_generated/dataModel";

const COMPACT_WINDOW_MS = 5 * 60 * 1000;
const AVATAR_COLORS = ["#e01e5a", "#36c5f0", "#2eb67d", "#ecb22e", "#1264a3"];

interface MessageListProps {
  channelId: Id<"channels">;
  channelName: string;
}

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function colorFor(name: string) {
  let hash = 0;
  for (const char of name) {
    hash = (hash + char.charCodeAt(0)) % AVATAR_COLORS.length;
  }
  return AVATAR_COLORS[hash] ?? AVATAR_COLORS[0];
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

function formatTime(timestamp: number) {
  return new Date(timestamp).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

function hasBody(body: string) {
  return body.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim().length > 0;
}

export const MessageList = ({ channelId, channelName }: MessageListProps) => {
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
          <div>
            <p className="text-lg font-bold text-[#1d1c1d]">#{channelName}</p>
            <p className="mt-1 text-sm text-[#616061]">
              This is the start of the #{channelName} channel.
            </p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col">
          {items.map((message, index) => {
            const previous = items[index - 1];
            const showDay =
              !previous || !isSameDay(previous._creationTime, message._creationTime);
            const compact =
              !!previous &&
              !showDay &&
              previous.memberId === message.memberId &&
              message._creationTime - previous._creationTime < COMPACT_WINDOW_MS;
            const showText = hasBody(message.body);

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
                <article
                  className={
                    compact
                      ? "group flex gap-2 rounded-md px-2 py-0.5 hover:bg-[#f8f8f8]"
                      : "group mt-2 flex gap-2 rounded-md px-2 py-1 hover:bg-[#f8f8f8]"
                  }
                >
                  {compact ? (
                    <time
                      dateTime={new Date(message._creationTime).toISOString()}
                      className="w-9 shrink-0 pt-0.5 text-center text-[10px] leading-5 text-transparent group-hover:text-[#616061]"
                    >
                      {formatTime(message._creationTime)}
                    </time>
                  ) : (
                    <Avatar className="mt-0.5 size-9">
                      <AvatarImage src={message.user.imageUrl} alt={message.user.name} />
                      <AvatarFallback
                        className="text-xs font-semibold text-white"
                        style={{ backgroundColor: colorFor(message.user.name) }}
                      >
                        {initials(message.user.name) || "?"}
                      </AvatarFallback>
                    </Avatar>
                  )}
                  <div className="min-w-0 flex-1">
                    {compact ? null : (
                      <div className="flex items-baseline gap-2">
                        <span className="text-sm font-bold text-[#1d1c1d]">
                          {message.user.name}
                        </span>
                        <time
                          dateTime={new Date(message._creationTime).toISOString()}
                          className="text-xs text-[#616061]"
                        >
                          {formatTime(message._creationTime)}
                        </time>
                      </div>
                    )}
                    {showText ? (
                      <div
                        className="message-body text-[15px] leading-snug break-words text-[#1d1c1d] [&_a]:text-[#1264a3] [&_a]:underline [&_li]:my-0.5 [&_ol]:my-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:min-h-5 [&_s]:line-through [&_ul]:my-1 [&_ul]:list-disc [&_ul]:pl-5"
                        dangerouslySetInnerHTML={{ __html: message.body }}
                      />
                    ) : null}
                    {message.image ? (
                      <a
                        href={message.image}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-block"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={message.image}
                          alt=""
                          className="max-h-80 max-w-sm rounded-md border border-[#e2e2e2] object-contain"
                        />
                      </a>
                    ) : null}
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
