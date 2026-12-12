"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { memberDisplayName } from "@/features/auth/lib/profile";
import { useCreateOrGetConversation } from "@/features/conversations/api/use-create-or-get-conversation";
import { useGetMember } from "@/features/members/api/use-get-member";
import { useMemberId } from "@/hooks/use-member-id";
import { useThreadPanel } from "@/hooks/use-thread-panel";
import { useWorkspaceId } from "@/hooks/use-workspace-id";
import { Id } from "../../../../../../convex/_generated/dataModel";

import { ChatInput } from "../../channel/[channelId]/chat-input";
import { MessageList } from "../../channel/[channelId]/message-list";
import { Profile } from "../../channel/[channelId]/profile";
import { Thread } from "../../channel/[channelId]/thread";
import { ConversationHeader } from "./header";

const MemberPage = () => {
  return (
    <Suspense
      fallback={
        <div className="flex h-full items-center justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <MemberPageContent />
    </Suspense>
  );
};

const MemberPageContent = () => {
  const router = useRouter();
  const workspaceId = useWorkspaceId();
  const memberId = useMemberId();
  const { parentMessageId, openThread, closeThread } = useThreadPanel(memberId);
  const { data: member, isLoading: memberLoading } = useGetMember({
    id: memberId,
  });
  const { mutate: getOrCreateConversation } = useCreateOrGetConversation();
  const [conversationId, setConversationId] =
    useState<Id<"conversations"> | null>(null);
  const [profileMemberId, setProfileMemberId] = useState<Id<"members"> | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!memberLoading && member === null) {
      router.replace(`/workspace/${workspaceId}`);
    }
  }, [member, memberLoading, router, workspaceId]);

  useEffect(() => {
    if (!memberId) return;

    let cancelled = false;
    setConversationId(null);
    setProfileMemberId(null);
    setError(null);

    getOrCreateConversation({ workspaceId, memberId })
      .then((id) => {
        if (!cancelled) setConversationId(id);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? err.message
            : "Could not open this conversation",
        );
      });

    return () => {
      cancelled = true;
    };
  }, [getOrCreateConversation, memberId, workspaceId]);

  if (memberLoading || (!conversationId && !error)) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!member || error) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <p className="text-sm text-muted-foreground">
          {error ?? "Member not found."}
        </p>
      </div>
    );
  }

  const name = memberDisplayName(member.user.name);

  const handleOpenThread = (messageId: Id<"messages">) => {
    setProfileMemberId(null);
    openThread(messageId);
  };

  const openProfile = (id: Id<"members">) => {
    closeThread();
    setProfileMemberId(id);
  };

  return (
    <div className="flex h-full min-h-0">
      <div className="flex h-full min-w-0 flex-1 flex-col">
        <ConversationHeader
          name={name}
          imageUrl={member.user.imageUrl}
          onOpenProfile={() => openProfile(member._id)}
        />
        {conversationId ? (
          <MessageList
            conversationId={conversationId}
            channelName={name}
            channelCreatedAt={member._creationTime}
            memberImageUrl={member.user.imageUrl}
            onOpenThread={handleOpenThread}
            onOpenProfile={openProfile}
          />
        ) : null}
        <ChatInput
          key={memberId}
          placeholder={`Message ${name}`}
          conversationId={conversationId ?? undefined}
          draftKey={`dm:${workspaceId}:${memberId}`}
          draftLabel={name}
          draftHref={`/workspace/${workspaceId}/member/${memberId}`}
        />
      </div>
      {parentMessageId ? (
        <Thread
          key={parentMessageId}
          messageId={parentMessageId}
          draftLabel={`Thread with ${name}`}
          draftHref={`/workspace/${workspaceId}/member/${memberId}?thread=${parentMessageId}`}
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

export default MemberPage;
