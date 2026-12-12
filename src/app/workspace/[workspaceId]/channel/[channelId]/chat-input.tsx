"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useMutation } from "convex/react";
import { toast } from "sonner";

import type { EditorValue } from "@/components/editor";
import { useCreateMessage } from "@/features/messages/api/use-create-message";
import { useComposerDraft } from "@/features/messages/lib/drafts";
import { useChannelId } from "@/hooks/use-channel-id";
import { useWorkspaceId } from "@/hooks/use-workspace-id";
import { api } from "../../../../../../convex/_generated/api";
import { Id } from "../../../../../../convex/_generated/dataModel";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

const Editor = dynamic(() => import("@/components/editor"), {
  ssr: false,
  loading: () => (
    <div className="h-[136px] rounded-md border border-[#d6d6d6] bg-white" />
  ),
});

interface ChatInputProps {
  placeholder: string;
  conversationId?: Id<"conversations">;
  draftKey: string;
  draftLabel: string;
  draftHref: string;
}

export const ChatInput = ({
  placeholder,
  conversationId,
  draftKey,
  draftLabel,
  draftHref,
}: ChatInputProps) => {
  const workspaceId = useWorkspaceId();
  const channelId = useChannelId();
  const { mutate: createMessage, isPending } = useCreateMessage();
  const generateUploadUrl = useMutation(api.upload.generateUploadUrl);
  const [isUploading, setIsUploading] = useState(false);
  const { ready, initialHtml, onChange } = useComposerDraft({
    id: draftKey,
    workspaceId,
    label: draftLabel,
    href: draftHref,
  });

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
    if (!conversationId && !channelId) return;

    setIsUploading(true);
    try {
      const storageId = image ? await uploadImage(image) : undefined;
      await createMessage(
        conversationId
          ? { body, image: storageId, workspaceId, conversationId }
          : { body, image: storageId, workspaceId, channelId },
        { throwError: true },
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to send message";
      toast.error(message);
      throw error;
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <footer className="shrink-0 px-5 pb-4">
      {ready ? (
        <Editor
          key={draftKey}
          variant="create"
          placeholder={placeholder}
          defaultHtml={initialHtml}
          disabled={isPending || isUploading}
          onSubmit={handleSubmit}
          onChange={onChange}
        />
      ) : (
        <div className="h-[136px] rounded-md border border-[#d6d6d6] bg-white" />
      )}
    </footer>
  );
};
