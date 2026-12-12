"use client";

import Link from "next/link";
import { SendHorizonal, X } from "lucide-react";

import {
  plainTextFromHtml,
  removeDraft,
  useDrafts,
} from "@/features/messages/lib/drafts";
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

const DraftsPage = () => {
  const workspaceId = useWorkspaceId();
  const drafts = useDrafts(workspaceId);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex h-[49px] shrink-0 items-center border-b px-4">
        <h1 className="text-lg font-bold text-[#1d1c1d]">Drafts and sent</h1>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {drafts.length ? (
          <ul>
            {drafts.map((draft) => (
              <li key={draft.id} className="border-b border-[#e8e8e8]">
                <div className="flex items-start gap-2 px-4 py-3 hover:bg-[#f8f8f8]">
                  <Link href={draft.href} className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="truncate text-sm font-bold text-[#1d1c1d]">
                        {draft.label}
                      </span>
                      <span className="shrink-0 text-xs text-[#616061]">
                        {formatWhen(draft.updatedAt)}
                      </span>
                    </span>
                    <span className="mt-0.5 block truncate text-sm text-[#1d1c1d]">
                      {plainTextFromHtml(draft.body)}
                    </span>
                  </Link>
                  <button
                    type="button"
                    aria-label={`Discard draft in ${draft.label}`}
                    onClick={() => removeDraft(draft.id)}
                    className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md text-[#616061] hover:bg-[#e8e8e8]"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <SendHorizonal className="size-10 text-[#616061]" />
            <p className="mt-3 text-base font-semibold text-[#1d1c1d]">
              No drafts
            </p>
            <p className="mt-1 max-w-sm text-sm text-[#616061]">
              Unsent messages from any channel or conversation show up here.
              Open one to finish it in the editor.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default DraftsPage;
