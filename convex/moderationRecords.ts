import { v } from "convex/values";

import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { internalMutation, mutation, query } from "./_generated/server";
import { hashMessageContent } from "./ai/contentHash";
import { messageToPlainText } from "./ai/messageText";
import { getCurrentUser } from "./users";

const CLAIM_WINDOW_MS = 2 * 60 * 1000;

const category = v.union(
  v.literal("harassment"),
  v.literal("hate_speech"),
  v.literal("profanity"),
  v.literal("threat"),
  v.literal("spam"),
  v.literal("none"),
);

const severity = v.union(
  v.literal("low"),
  v.literal("medium"),
  v.literal("high"),
);

const reviewDecision = v.union(
  v.literal("reviewed"),
  v.literal("dismissed"),
  v.literal("actioned"),
);

const listFilter = v.union(
  v.literal("flagged"),
  v.literal("high"),
  v.literal("reviewed"),
  v.literal("dismissed"),
  v.literal("actioned"),
  v.literal("failed"),
  v.literal("clear"),
);

function storedError(error: string) {
  const message = error.replace(/\s+/g, " ").trim().slice(0, 300);
  if (/api[_ -]?key|authorization|bearer /i.test(message)) {
    return "Moderation provider request failed";
  }
  return message || "Moderation failed";
}

async function memberInWorkspace(
  ctx: QueryCtx | MutationCtx,
  workspaceId: Id<"workspaces">,
  userId: Id<"users">,
) {
  return ctx.db
    .query("members")
    .withIndex("by_workspace_id_user_id", (q) =>
      q.eq("workspaceId", workspaceId).eq("userId", userId),
    )
    .unique();
}

async function requireAdmin(
  ctx: QueryCtx | MutationCtx,
  workspaceId: Id<"workspaces">,
) {
  const user = await getCurrentUser(ctx);
  if (!user) throw new Error("Unauthorized");
  const member = await memberInWorkspace(ctx, workspaceId, user._id);
  if (!member || member.role !== "admin") throw new Error("Unauthorized");
  return member;
}

async function resultForVersion(
  ctx: QueryCtx | MutationCtx,
  messageId: Id<"messages">,
  contentHash: string,
) {
  return ctx.db
    .query("moderationResults")
    .withIndex("by_message_id_and_content_hash", (q) =>
      q.eq("messageId", messageId).eq("contentHash", contentHash),
    )
    .unique();
}

export async function enqueueModeration(
  ctx: MutationCtx,
  message: Doc<"messages">,
) {
  const plain = messageToPlainText(message.body);
  if (!plain || plain.length > 6000) return;

  const contentHash = await hashMessageContent(message.body);
  const existing = await resultForVersion(ctx, message._id, contentHash);
  if (existing) return;

  await ctx.db.insert("moderationResults", {
    messageId: message._id,
    workspaceId: message.workspaceId,
    contentHash,
    messageVersion: message.updatedAt ?? message._creationTime,
    senderId: message.memberId,
    requiresHumanReview: false,
    status: "pending",
    createdAt: Date.now(),
  });

  await ctx.scheduler.runAfter(0, internal.moderation.runOnMessage, {
    messageId: message._id,
    contentHash,
  });
}

export const claim = internalMutation({
  args: {
    messageId: v.id("messages"),
    contentHash: v.string(),
  },
  handler: async (ctx, args) => {
    const row = await resultForVersion(ctx, args.messageId, args.contentHash);
    if (!row) return { state: "missing" as const };
    if (row.status !== "pending") return { state: "done" as const };
    if (row.claimedAt && Date.now() - row.claimedAt < CLAIM_WINDOW_MS) {
      return { state: "running" as const };
    }

    const message = await ctx.db.get(args.messageId);
    if (!message) return { state: "deleted" as const, resultId: row._id };

    const currentHash = await hashMessageContent(message.body);
    if (currentHash !== args.contentHash) {
      return { state: "stale" as const, resultId: row._id };
    }

    await ctx.db.patch(row._id, { claimedAt: Date.now() });
    return { state: "claimed" as const, resultId: row._id };
  },
});

export const finish = internalMutation({
  args: {
    resultId: v.id("moderationResults"),
    contentHash: v.string(),
    error: v.optional(v.string()),
    result: v.optional(
      v.object({
        isViolation: v.boolean(),
        category,
        severity,
        confidence: v.number(),
        explanation: v.string(),
        evidence: v.array(v.string()),
        requiresHumanReview: v.boolean(),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const row = await ctx.db.get(args.resultId);
    if (!row || row.contentHash !== args.contentHash) return;
    if (row.status !== "pending") return;

    const message = await ctx.db.get(row.messageId);
    const currentHash = message
      ? await hashMessageContent(message.body)
      : null;
    if (!message || currentHash !== row.contentHash) {
      await ctx.db.patch(row._id, {
        status: "failed",
        error: message
          ? "Message changed before moderation finished"
          : "Message was deleted before moderation",
        requiresHumanReview: false,
      });
      return;
    }

    if (args.error || !args.result) {
      await ctx.db.patch(row._id, {
        status: "failed",
        error: storedError(args.error ?? "Moderation failed"),
        requiresHumanReview: false,
      });
      return;
    }

    const needsReview = args.result.requiresHumanReview;
    await ctx.db.patch(row._id, {
      status: needsReview ? "pending" : "recorded",
      isViolation: args.result.isViolation,
      category: args.result.category,
      severity: args.result.severity,
      confidence: args.result.confidence,
      explanation: args.result.explanation,
      evidence: args.result.evidence,
      requiresHumanReview: needsReview,
      error: undefined,
    });
  },
});

export const list = query({
  args: {
    workspaceId: v.id("workspaces"),
    filter: listFilter,
    category: v.optional(category),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.workspaceId);

    const rows = await ctx.db
      .query("moderationResults")
      .withIndex("by_workspace_id", (q) =>
        q.eq("workspaceId", args.workspaceId),
      )
      .order("desc")
      .take(100);

    const matched = rows.filter((row) => {
      if (args.category && row.category !== args.category) return false;
      if (args.filter === "flagged") {
        return row.status === "pending" && row.requiresHumanReview;
      }
      if (args.filter === "high") return row.severity === "high";
      if (args.filter === "clear") return row.status === "recorded";
      return row.status === args.filter;
    });

    const items = [];
    for (const row of matched) {
      const message = await ctx.db.get(row.messageId);
      const sender = await ctx.db.get(row.senderId);
      const senderUser = sender ? await ctx.db.get(sender.userId) : null;
      const channel = message?.channelId
        ? await ctx.db.get(message.channelId)
        : null;
      const workspace = await ctx.db.get(row.workspaceId);
      const current =
        message !== null &&
        (await hashMessageContent(message.body)) === row.contentHash;

      items.push({
        _id: row._id,
        messageId: row.messageId,
        workspaceId: row.workspaceId,
        workspaceName: workspace?.name ?? "Workspace",
        channelName: channel?.name,
        conversation: Boolean(message?.conversationId),
        senderName: senderUser?.name ?? "Member",
        body: message ? messageToPlainText(message.body) : null,
        current,
        category: row.category,
        severity: row.severity,
        confidence: row.confidence,
        explanation: row.explanation,
        evidence: row.evidence ?? [],
        requiresHumanReview: row.requiresHumanReview,
        status: row.status,
        error: row.error,
        createdAt: row.createdAt,
        reviewedAt: row.reviewedAt,
      });
    }

    return items;
  },
});

export const review = mutation({
  args: {
    resultId: v.id("moderationResults"),
    decision: reviewDecision,
  },
  handler: async (ctx, args) => {
    const row = await ctx.db.get(args.resultId);
    if (!row) throw new Error("Moderation result not found");

    const admin = await requireAdmin(ctx, row.workspaceId);
    if (!row.requiresHumanReview || row.status !== "pending") {
      throw new Error("This result cannot be reviewed");
    }

    await ctx.db.patch(row._id, {
      status: args.decision,
      reviewedBy: admin._id,
      reviewedAt: Date.now(),
    });
    return row._id;
  },
});

export const myFlags = query({
  args: { workspaceId: v.id("workspaces") },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) return [];
    const member = await memberInWorkspace(ctx, args.workspaceId, user._id);
    if (!member) return [];

    const rows = await ctx.db
      .query("moderationResults")
      .withIndex("by_sender_id", (q) => q.eq("senderId", member._id))
      .order("desc")
      .take(20);

    const flags = [];
    for (const row of rows) {
      if (row.workspaceId !== args.workspaceId) continue;
      if (row.status !== "pending" || !row.requiresHumanReview) continue;
      const message = await ctx.db.get(row.messageId);
      if (!message) continue;
      if ((await hashMessageContent(message.body)) !== row.contentHash) continue;
      flags.push({
        resultId: row._id,
        messageId: row.messageId,
        category: row.category ?? "none",
        severity: row.severity ?? "low",
        explanation: row.explanation ?? "This message was flagged for review.",
        body: messageToPlainText(message.body),
      });
    }
    return flags;
  },
});
