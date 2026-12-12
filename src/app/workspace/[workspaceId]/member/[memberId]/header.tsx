"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface ConversationHeaderProps {
  name: string;
  imageUrl?: string;
  onOpenProfile: () => void;
}

export const ConversationHeader = ({
  name,
  imageUrl,
  onOpenProfile,
}: ConversationHeaderProps) => {
  return (
    <header className="flex h-[49px] shrink-0 items-center border-b bg-white px-4">
      <button
        type="button"
        onClick={onOpenProfile}
        aria-label={`View ${name}'s profile`}
        className="flex min-w-0 items-center gap-2 rounded-md px-2 py-1.5 hover:bg-accent"
      >
        <Avatar className="size-6 shrink-0">
          <AvatarImage src={imageUrl} alt={name} />
          <AvatarFallback className="bg-sky-500 text-[10px] font-medium text-white">
            {name.charAt(0).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <span className="truncate text-lg font-semibold text-foreground">
          {name}
        </span>
      </button>
    </header>
  );
};
