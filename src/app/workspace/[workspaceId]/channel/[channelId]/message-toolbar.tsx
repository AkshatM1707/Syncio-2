"use client";

import { MessageSquareText, Pencil, Smile, Trash } from "lucide-react";

import { EmojiPopover } from "@/components/emoji-popover";
import { Hint } from "@/components/hint";

const actionClass =
  "flex size-7 items-center justify-center rounded-md text-[#616061] hover:bg-[#f2f2f2] hover:text-[#1d1c1d] disabled:pointer-events-none disabled:opacity-40";

interface MessageToolbarProps {
  isAuthor: boolean;
  disabled?: boolean;
  hideThread?: boolean;
  onReaction: (emoji: string) => void;
  onThread: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onPickerOpenChange: (open: boolean) => void;
}

export const MessageToolbar = ({
  isAuthor,
  disabled,
  hideThread,
  onReaction,
  onThread,
  onEdit,
  onDelete,
  onPickerOpenChange,
}: MessageToolbarProps) => {
  return (
    <div className="flex items-center rounded-md border border-[#e2e2e2] bg-white p-0.5 shadow-sm">
      <EmojiPopover
        hint="Add reaction"
        onEmojiSelect={onReaction}
        onOpenChange={onPickerOpenChange}
      >
        <button
          type="button"
          disabled={disabled}
          className={actionClass}
          aria-label="Add reaction"
        >
          <Smile className="size-4" />
        </button>
      </EmojiPopover>
      {hideThread ? null : (
        <Hint description="Reply in thread" side="top">
          <button
            type="button"
            disabled={disabled}
            className={actionClass}
            aria-label="Reply in thread"
            onClick={onThread}
          >
            <MessageSquareText className="size-4" />
          </button>
        </Hint>
      )}
      {isAuthor ? (
        <>
          <Hint description="Edit message" side="top">
            <button
              type="button"
              disabled={disabled}
              className={actionClass}
              aria-label="Edit message"
              onClick={onEdit}
            >
              <Pencil className="size-4" />
            </button>
          </Hint>
          <Hint description="Delete message" side="top">
            <button
              type="button"
              disabled={disabled}
              className={actionClass}
              aria-label="Delete message"
              onClick={onDelete}
            >
              <Trash className="size-4" />
            </button>
          </Hint>
        </>
      ) : null}
    </div>
  );
};
