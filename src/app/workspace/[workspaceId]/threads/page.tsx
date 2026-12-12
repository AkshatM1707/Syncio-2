"use client";

import Link from "next/link";
import { Hash, Loader2, MessageSquareText } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { memberDisplayName } from "@/features/auth/lib/profile";
import { plainTextFromHtml } from "@/features/messages/lib/drafts";
import { useGetThreads } from "@/features/messages/api/use-get-threads";
import { useWorkspaceId } from "@/hooks/use-workspace-id";

function formatWhen(timestamp: number) {
  const date = new Date(timestamp);
  const time = date.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  const sameDay = (left: Date, right: Date) =>
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate();

  if (sameDay(date, today)) return `Today at ${time}`;
  if (sameDay(date, yesterday)) return `Yesterday at ${time}`;

  return `${date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  })} at ${time}`;
}

const ThreadsPage = () => {
  const workspaceId = useWorkspaceId();
  const { data: threads, isLoading } = useGetThreads({ workspaceId });

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex h-[49px] shrink-0 items-center border-b px-4">
        <h1 className="text-lg font-bold text-[#1d1c1d]">Threads</h1>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="flex h-full items-center justify-center">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          </div>
        ) : threads?.length ? (
          <ul>
            {threads.map((thread) => {
              const author = memberDisplayName(thread.user.name);
              const preview =
                plainTextFromHtml(thread.body) ||
                (thread.image ? "Sent an image" : "Message");
              const location = thread.channelId
                ? `#${thread.locationLabel}`
                : memberDisplayName(thread.locationLabel);
              const href = thread.channelId
                ? `/workspace/${workspaceId}/channel/${thread.channelId}?thread=${thread._id}`
                : thread.otherMemberId
                  ? `/workspace/${workspaceId}/member/${thread.otherMemberId}?thread=${thread._id}`
                  : null;

              if (!href) return null;

              return (
                <li key={thread._id} className="border-b border-[#e8e8e8]">
                  <Link
                    href={href}
                    className="flex gap-3 px-4 py-3 transition-colors hover:bg-[#f8f8f8]"
                  >
                    {thread.channelId ? (
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-[#f2f2f2] text-[#616061]">
                        <Hash className="size-4" />
                      </span>
                    ) : (
                      <Avatar className="size-9 shrink-0">
                        <AvatarImage
                          src={thread.locationImageUrl ?? undefined}
                          alt={location}
                        />
                        <AvatarFallback className="bg-sky-500 text-sm font-medium text-white">
                          {location.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="truncate text-sm font-bold text-[#1d1c1d]">
                          {location}
                        </span>
                        <span className="shrink-0 text-xs text-[#616061]">
                          {formatWhen(thread.threadTimestamp)}
                        </span>
                      </span>
                      <span className="mt-0.5 block truncate text-sm text-[#1d1c1d]">
                        <span className="font-semibold">{author}: </span>
                        {preview}
                      </span>
                      <span className="mt-1 block text-xs text-[#1264a3]">
                        {thread.threadCount === 1
                          ? "1 reply"
                          : `${thread.threadCount} replies`}
                        {thread.threadName ? (
                          <span className="font-normal text-[#616061]">
                            {" "}
                            · Last reply from{" "}
                            {memberDisplayName(thread.threadName)}
                          </span>
                        ) : null}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <MessageSquareText className="size-10 text-[#616061]" />
            <p className="mt-3 text-base font-semibold text-[#1d1c1d]">
              No threads yet
            </p>
            <p className="mt-1 max-w-sm text-sm text-[#616061]">
              Replies in channels and direct messages show up here. Open one to
              jump back into the conversation.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ThreadsPage;
