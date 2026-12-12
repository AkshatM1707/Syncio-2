"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { EditorValue } from "@/components/editor";
import { Hint } from "@/components/hint";
import { useConfirm } from "@/hooks/use-confirm";
import { useRemoveMessage } from "@/features/messages/api/use-remove-message";
import { useToggleReaction } from "@/features/messages/api/use-toggle-reaction";
import { useUpdateMessage } from "@/features/messages/api/use-update-message";
import { cn } from "@/lib/utils";
import { Id } from "../../../../../../convex/_generated/dataModel";

import { MessageToolbar } from "./message-toolbar";

const Editor = dynamic(() => import("@/components/editor"), {
  ssr: false,
  loading: () => (
    <div className="h-[120px] rounded-md border border-[#d6d6d6] bg-white" />
  ),
});

const AVATAR_COLORS = ["#e01e5a", "#36c5f0", "#2eb67d", "#ecb22e", "#1264a3"];

export interface ChannelMessage {
  _id: Id<"messages">;
  _creationTime: number;
  body: string;
  image: string | null;
  memberId: Id<"members">;
  updatedAt?: number;
  user: {
    name: string;
    imageUrl?: string;
  };
  reactions: {
    value: string;
    count: number;
    memberIds: Id<"members">[];
    names: string[];
  }[];
  threadCount: number;
  threadImage?: string;
  threadName?: string;
}

interface MessageProps {
  message: ChannelMessage;
  compact: boolean;
  isAuthor: boolean;
  currentMemberId?: Id<"members">;
  hideThread?: boolean;
  onThread: (messageId: Id<"messages">) => void;
  onOpenProfile: (memberId: Id<"members">) => void;
  onDeleted?: (messageId: Id<"messages">) => void;
}

export function messageInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function messageAvatarColor(name: string) {
  let hash = 0;
  for (const char of name) {
    hash = (hash + char.charCodeAt(0)) % AVATAR_COLORS.length;
  }
  return AVATAR_COLORS[hash] ?? AVATAR_COLORS[0];
}

function formatTime(timestamp: number) {
  return new Date(timestamp).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

function hasBody(body: string) {
  return (
    body
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/g, " ")
      .trim().length > 0
  );
}

export const Message = ({
  message,
  compact,
  isAuthor,
  currentMemberId,
  hideThread,
  onThread,
  onOpenProfile,
  onDeleted,
}: MessageProps) => {
  const [editing, setEditing] = useState(false);
  const [toolbarPinned, setToolbarPinned] = useState(false);
  const { mutate: updateMessage, isPending: isUpdating } = useUpdateMessage();
  const { mutate: removeMessage, isPending: isRemoving } = useRemoveMessage();
  const { mutate: toggleReaction } = useToggleReaction();
  const [ConfirmDialog, confirm] = useConfirm({
    title: "Delete message?",
    message: "This permanently deletes the message. This cannot be undone.",
    variant: "destructive",
    confirmText: "Delete",
  });

  const showText = hasBody(message.body);
  const busy = isUpdating || isRemoving;

  const handleReaction = (value: string) => {
    void toggleReaction(
      { messageId: message._id, value },
      {
        onError(error) {
          toast.error(error.message);
        },
      },
    );
  };

  const handleDelete = async () => {
    const ok = await confirm();
    if (!ok) return;

    await removeMessage(
      { id: message._id },
      {
        onSuccess() {
          onDeleted?.(message._id);
        },
        onError(error) {
          toast.error(error.message);
        },
      },
    );
  };

  const handleUpdate = async ({ body }: EditorValue) => {
    await updateMessage(
      { id: message._id, body },
      {
        throwError: true,
        onSuccess() {
          setEditing(false);
        },
        onError(error) {
          toast.error(error.message);
        },
      },
    );
  };

  return (
    <>
      <ConfirmDialog />
      <article
        className={cn(
          "group relative flex gap-2 rounded-md px-2 hover:bg-[#f8f8f8]",
          compact ? "py-0.5" : "mt-2 py-1",
          toolbarPinned && "bg-[#f8f8f8]",
        )}
      >
        {editing ? null : (
          <div
            className={cn(
              "absolute top-0 right-1 z-10 -translate-y-1/2",
              toolbarPinned
                ? "flex"
                : "hidden group-hover:flex group-focus-within:flex",
            )}
          >
            <MessageToolbar
              isAuthor={isAuthor}
              disabled={busy}
              hideThread={hideThread}
              onReaction={handleReaction}
              onThread={() => onThread(message._id)}
              onEdit={() => setEditing(true)}
              onDelete={() => {
                void handleDelete();
              }}
              onPickerOpenChange={setToolbarPinned}
            />
          </div>
        )}
        {compact ? (
          <time
            dateTime={new Date(message._creationTime).toISOString()}
            className="w-9 shrink-0 pt-0.5 text-center text-[10px] leading-5 text-transparent group-hover:text-[#616061]"
          >
            {formatTime(message._creationTime)}
          </time>
        ) : (
          <button
            type="button"
            onClick={() => onOpenProfile(message.memberId)}
            aria-label={`View ${message.user.name}'s profile`}
            className="mt-0.5 shrink-0 rounded-full"
          >
            <Avatar className="size-9">
              <AvatarImage
                src={message.user.imageUrl}
                alt={message.user.name}
              />
              <AvatarFallback
                className="text-xs font-semibold text-white"
                style={{
                  backgroundColor: messageAvatarColor(message.user.name),
                }}
              >
                {messageInitials(message.user.name) || "?"}
              </AvatarFallback>
            </Avatar>
          </button>
        )}
        <div className="min-w-0 flex-1">
          {compact ? null : (
            <div className="flex items-baseline gap-2">
              <button
                type="button"
                onClick={() => onOpenProfile(message.memberId)}
                className="text-sm font-bold text-[#1d1c1d] hover:underline"
              >
                {message.user.name}
              </button>
              <time
                dateTime={new Date(message._creationTime).toISOString()}
                className="text-xs text-[#616061]"
              >
                {formatTime(message._creationTime)}
              </time>
              {message.updatedAt ? (
                <span className="text-xs text-[#616061]">(edited)</span>
              ) : null}
            </div>
          )}
          {editing ? (
            <div className="pt-1">
              <Editor
                key={message._id}
                variant="update"
                defaultHtml={message.body || undefined}
                disabled={isUpdating}
                allowEmpty={Boolean(message.image)}
                onCancel={() => setEditing(false)}
                onSubmit={handleUpdate}
                placeholder="Edit message"
              />
            </div>
          ) : showText ? (
            <div className="text-[15px] leading-snug text-[#1d1c1d]">
              <div
                className="message-body break-words [&_a]:text-[#1264a3] [&_a]:underline [&_li]:my-0.5 [&_ol]:my-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:min-h-5 [&_s]:line-through [&_ul]:my-1 [&_ul]:list-disc [&_ul]:pl-5"
                dangerouslySetInnerHTML={{ __html: message.body }}
              />
              {message.updatedAt && compact ? (
                <span className="text-[11px] text-[#616061]">(edited)</span>
              ) : null}
            </div>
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
          {message.reactions.length > 0 ? (
            <div className="mt-1 flex flex-wrap gap-1">
              {message.reactions.map((reaction) => {
                const reacted = currentMemberId
                  ? reaction.memberIds.includes(currentMemberId)
                  : false;
                return (
                  <Hint
                    key={reaction.value}
                    description={reaction.names.join(", ") || reaction.value}
                    side="top"
                  >
                    <button
                      type="button"
                      onClick={() => handleReaction(reaction.value)}
                      className={cn(
                        "flex h-6 items-center gap-1 rounded-full border px-2 text-xs",
                        reacted
                          ? "border-[#1264a3] bg-[#e8f5fa] text-[#1264a3]"
                          : "border-[#e2e2e2] bg-white text-[#1d1c1d] hover:bg-[#f8f8f8]",
                      )}
                    >
                      <span>{reaction.value}</span>
                      <span className="font-semibold">{reaction.count}</span>
                    </button>
                  </Hint>
                );
              })}
            </div>
          ) : null}
          {!hideThread && message.threadCount > 0 ? (
            <button
              type="button"
              onClick={() => onThread(message._id)}
              className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-[#1264a3] hover:underline"
            >
              {message.threadImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={message.threadImage}
                  alt=""
                  className="size-4 rounded-sm object-cover"
                />
              ) : null}
              {message.threadCount === 1
                ? "1 reply"
                : `${message.threadCount} replies`}
              {message.threadName ? (
                <span className="font-normal text-[#616061]">
                  Last reply from {message.threadName}
                </span>
              ) : null}
            </button>
          ) : null}
        </div>
      </article>
    </>
  );
};
