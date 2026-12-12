"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { Id } from "../../convex/_generated/dataModel";

export function useThreadPanel(resetKey?: string) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const threadParam = searchParams.get("thread");
  const [parentMessageId, setParentMessageId] = useState<Id<"messages"> | null>(
    null,
  );

  useEffect(() => {
    setParentMessageId(threadParam ? (threadParam as Id<"messages">) : null);
  }, [resetKey, threadParam]);

  const openThread = (messageId: Id<"messages">) => {
    setParentMessageId(messageId);
    const params = new URLSearchParams(searchParams.toString());
    params.set("thread", messageId);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const closeThread = () => {
    setParentMessageId(null);
    if (!threadParam) return;
    const params = new URLSearchParams(searchParams.toString());
    params.delete("thread");
    const next = params.toString();
    router.replace(next ? `${pathname}?${next}` : pathname, { scroll: false });
  };

  return { parentMessageId, openThread, closeThread };
}
