"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useMutation } from "convex/react";
import { Loader2, X } from "lucide-react";
import { toast } from "sonner";

import type { EditorValue } from "@/components/editor";
import { useCreateMessage } from "@/features/messages/api/use-create-message";
import { useComposerDraft } from "@/features/messages/lib/drafts";
import { useGetMessage } from "@/features/messages/api/use-get-message";
import { useGetReplies } from "@/features/messages/api/use-get-replies";
import { useCurrentMember } from "@/features/members/api/use-current-member";
import { useChannelId } from "@/hooks/use-channel-id";
import { useWorkspaceId } from "@/hooks/use-workspace-id";
import { api } from "../../../../../../convex/_generated/api";
import { Id } from "../../../../../../convex/_generated/dataModel";

import { Message } from "./message";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const COMPACT_WINDOW_MS = 5 * 60 * 1000;

const Editor = dynamic(() => import("@/components/editor"), {
  ssr: false,
  loading: () => (
    <div className="h-[136px] rounded-md border border-[#d6d6d6] bg-white" />
  ),
});

interface ThreadProps {
  messageId: Id<"messages">;
  draftLabel: string;
  draftHref: string;
  onClose: () => void;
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

export const Thread = ({
  messageId,
  draftLabel,
  draftHref,
  onClose,
  onOpenProfile,
}: ThreadProps) => {
  const workspaceId = useWorkspaceId();
  const channelId = useChannelId();
  const { ready, initialHtml, onChange } = useComposerDraft({
    id: `thread:${workspaceId}:${messageId}`,
    workspaceId,
    label: draftLabel,
    href: draftHref,
  });
  const { data: message, isLoading } = useGetMessage({ id: messageId });
  const { data: replies, isLoading: repliesLoading } = useGetReplies({
    parentMessageId: messageId,
  });
  const { data: currentMember } = useCurrentMember({ workspaceId });
  const { mutate: createMessage, isPending } = useCreateMessage();
  const generateUploadUrl = useMutation(api.upload.generateUploadUrl);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    if (!isLoading && message === null) onClose();
  }, [isLoading, message, onClose]);

  const uploadImage = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      throw new Error("Only images can be attached");
    }
    if (file.size > MAX_IMAGE_BYTES) {
      throw new Error("Image must be 10MB or smaller");
    }

    const postUrl = await generateUploadUrl();
    const result = await fetch(postUrl, {
      method: "POST",
      headers: { "Content-Type": file.type },
      body: file,
    });
    if (!result.ok) {
      throw new Error("Failed to upload image");
    }

    const { storageId } = (await result.json()) as {
      storageId: Id<"_storage">;
    };
    return storageId;
  };

  const handleSubmit = async ({ body, image }: EditorValue) => {
    if (!message) return;
    if (!channelId && !message.conversationId) return;

    setIsUploading(true);
    try {
      const storageId = image ? await uploadImage(image) : undefined;
      await createMessage(
        {
          body,
          image: storageId,
          workspaceId,
          channelId,
          conversationId: channelId ? undefined : message.conversationId,
          parentMessageId: messageId,
        },
        { throwError: true },
      );
    } catch (error) {
      const description =
        error instanceof Error ? error.message : "Failed to send reply";
      toast.error(description);
      throw error;
    } finally {
      setIsUploading(false);
    }
  };

  const items = replies ?? [];

  return (
    <aside className="flex h-full w-[400px] shrink-0 flex-col border-l border-[#e2e2e2] bg-white">
      <header className="flex h-[49px] shrink-0 items-center justify-between border-b px-4">
        <h2 className="text-sm font-bold text-[#1d1c1d]">Thread</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close thread"
          className="flex size-7 items-center justify-center rounded-md text-[#616061] hover:bg-[#f2f2f2]"
        >
          <X className="size-4" />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
        {isLoading || !message ? (
          <div className="flex h-full items-center justify-center">
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            <Message
              message={message}
              compact={false}
              isAuthor={
                !!currentMember && message.memberId === currentMember._id
              }
              currentMemberId={currentMember?._id}
              hideThread
              onThread={() => {}}
              onOpenProfile={onOpenProfile}
              onDeleted={onClose}
            />
            <div className="my-3 h-px bg-[#e8e8e8]" />
            {repliesLoading ? (
              <div className="flex justify-center py-6">
                <Loader2 className="size-5 animate-spin text-muted-foreground" />
              </div>
            ) : items.length === 0 ? (
              <p className="px-2 py-2 text-sm text-[#616061]">
                No replies yet.
              </p>
            ) : (
              items.map((reply, index) => {
                const previous = items[index - 1];
                const compact =
                  !!previous &&
                  isSameDay(previous._creationTime, reply._creationTime) &&
                  previous.memberId === reply.memberId &&
                  reply._creationTime - previous._creationTime <
                    COMPACT_WINDOW_MS;

                return (
                  <Message
                    key={reply._id}
                    message={reply}
                    compact={compact}
                    isAuthor={
                      !!currentMember && reply.memberId === currentMember._id
                    }
                    currentMemberId={currentMember?._id}
                    hideThread
                    onThread={() => {}}
                    onOpenProfile={onOpenProfile}
                  />
                );
              })
            )}
          </>
        )}
      </div>
      <footer className="shrink-0 px-3 pt-2 pb-3">
        {ready ? (
          <Editor
            variant="create"
            placeholder="Reply…"
            defaultHtml={initialHtml}
            disabled={isPending || isUploading || !message}
            onSubmit={handleSubmit}
            onChange={onChange}
          />
        ) : (
          <div className="h-[136px] rounded-md border border-[#d6d6d6] bg-white" />
        )}
      </footer>
    </aside>
  );
};
