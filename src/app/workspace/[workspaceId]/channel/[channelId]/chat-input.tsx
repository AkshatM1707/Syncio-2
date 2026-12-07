"use client";

import dynamic from "next/dynamic";
import { toast } from "sonner";

import type { EditorValue } from "@/components/editor";
import { useCreateMessage } from "@/features/messages/api/use-create-message";
import { useChannelId } from "@/hooks/use-channel-id";
import { useWorkspaceId } from "@/hooks/use-workspace-id";

const Editor = dynamic(() => import("@/components/editor"), {
  ssr: false,
  loading: () => (
    <div className="h-[136px] rounded-md border border-[#d6d6d6] bg-white" />
  ),
});

interface ChatInputProps {
  placeholder: string;
}

export const ChatInput = ({ placeholder }: ChatInputProps) => {
  const workspaceId = useWorkspaceId();
  const channelId = useChannelId();
  const { mutate: createMessage, isPending } = useCreateMessage();

  const handleSubmit = async ({ body }: EditorValue) => {
    if (!channelId) return;

    await createMessage(
      { body, workspaceId, channelId },
      {
        throwError: true,
        onError(error) {
          toast.error(error.message);
        },
      }
    );
  };

  return (
    <footer className="shrink-0 px-5 pb-4">
      <Editor
        key={placeholder}
        variant="create"
        placeholder={placeholder}
        disabled={isPending}
        onSubmit={handleSubmit}
      />
    </footer>
  );
};
