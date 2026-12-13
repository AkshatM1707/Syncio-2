"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { Loader2, ShieldAlert } from "lucide-react";
import { toast } from "sonner";

import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { useWorkspaceId } from "@/hooks/use-workspace-id";
import { useCurrentMember } from "@/features/members/api/use-current-member";

const filters = [
  { id: "flagged", label: "Pending review" },
  { id: "high", label: "High severity" },
  { id: "reviewed", label: "Reviewed" },
  { id: "dismissed", label: "Dismissed" },
  { id: "actioned", label: "Actioned" },
  { id: "failed", label: "Failed" },
  { id: "clear", label: "Not flagged" },
] as const;

const categories = [
  "harassment",
  "hate_speech",
  "profanity",
  "threat",
  "spam",
  "none",
] as const;

type FilterId = (typeof filters)[number]["id"];

function formatWhen(timestamp: number) {
  return new Date(timestamp).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function ModerationPage() {
  const workspaceId = useWorkspaceId();
  const { data: currentMember, isLoading: memberLoading } = useCurrentMember({
    workspaceId,
  });
  const [filter, setFilter] = useState<FilterId>("flagged");
  const [category, setCategory] = useState<(typeof categories)[number] | "">("");
  const review = useMutation(api.moderationRecords.review);
  const isAdmin = currentMember?.role === "admin";
  const results = useQuery(
    api.moderationRecords.list,
    isAdmin
      ? {
          workspaceId,
          filter,
          category: category || undefined,
        }
      : "skip",
  );

  if (memberLoading || (isAdmin && results === undefined)) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex h-full items-center justify-center px-6 text-sm text-muted-foreground">
        Only workspace admins can review moderation.
      </div>
    );
  }

  const decide = (
    resultId: Id<"moderationResults">,
    decision: "reviewed" | "dismissed" | "actioned",
  ) => {
    void review({ resultId, decision })
      .then(() => toast.success("Review saved"))
      .catch((error: Error) => toast.error(error.message));
  };

  return (
    <div className="flex h-full flex-col">
      <header className="flex h-[49px] items-center gap-2 border-b px-4">
        <ShieldAlert className="size-4 text-[#5E2C5F]" />
        <h1 className="text-lg font-bold">Moderation</h1>
      </header>
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
        <div className="flex flex-wrap gap-2">
          {filters.map((item) => (
            <Button
              key={item.id}
              type="button"
              size="sm"
              variant={filter === item.id ? "default" : "outline"}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
            </Button>
          ))}
          <select
            className="h-8 rounded-md border bg-background px-2 text-sm"
            value={category}
            onChange={(event) =>
              setCategory(event.target.value as (typeof categories)[number] | "")
            }
            aria-label="Filter by category"
          >
            <option value="">All categories</option>
            {categories.map((item) => (
              <option key={item} value={item}>
                {item.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </div>

        {results.length === 0 ? (
          <p className="text-sm text-muted-foreground">No moderation results.</p>
        ) : (
          <ul className="space-y-3">
            {results.map((item) => (
              <li key={item._id} className="rounded-lg border p-4">
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">
                    {item.senderName}
                  </span>
                  <span>{item.workspaceName}</span>
                  <span>
                    {item.channelName
                      ? `#${item.channelName}`
                      : item.conversation
                        ? "Direct message"
                        : "Message"}
                  </span>
                  <span>{formatWhen(item.createdAt)}</span>
                  <span className="rounded bg-muted px-1.5 py-0.5 uppercase">
                    {item.status}
                  </span>
                  {!item.current ? <span>Previous version</span> : null}
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm">
                  {item.body ?? "Message deleted"}
                </p>
                <dl className="mt-3 grid gap-1 text-sm text-muted-foreground">
                  <div>
                    Category: {item.category?.replaceAll("_", " ") ?? "—"} ·
                    Severity: {item.severity ?? "—"} · Confidence:{" "}
                    {item.confidence === undefined
                      ? "—"
                      : item.confidence.toFixed(2)}
                  </div>
                  {item.explanation ? <div>{item.explanation}</div> : null}
                  {item.error ? <div>Error: {item.error}</div> : null}
                  {item.evidence.length > 0 ? (
                    <div>Evidence: {item.evidence.join(" · ")}</div>
                  ) : null}
                </dl>
                {item.status === "pending" && item.requiresHumanReview ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => decide(item._id, "reviewed")}
                    >
                      Mark reviewed
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => decide(item._id, "dismissed")}
                    >
                      Dismiss
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => decide(item._id, "actioned")}
                    >
                      Mark actioned
                    </Button>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
