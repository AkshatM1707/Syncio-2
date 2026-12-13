"use node";

import { v } from "convex/values";
import { makeFunctionReference } from "convex/server";

import type { Id } from "./_generated/dataModel";
import { internalAction } from "./_generated/server";
import {
  moderateMessage,
  type ModerationRequest,
} from "./ai/moderationService";
import type { ModerationResult } from "./ai/moderationSchema";

const getForMessage = makeFunctionReference<
  "query",
  { messageId: Id<"messages"> },
  ModerationRequest | null
>("moderationContext:getForMessage");

const claim = makeFunctionReference<
  "mutation",
  { messageId: Id<"messages">; contentHash: string },
  | { state: "missing" }
  | { state: "done" }
  | { state: "running" }
  | { state: "deleted"; resultId: Id<"moderationResults"> }
  | { state: "stale"; resultId: Id<"moderationResults"> }
  | { state: "claimed"; resultId: Id<"moderationResults"> }
>("moderationRecords:claim");

const finish = makeFunctionReference<
  "mutation",
  {
    resultId: Id<"moderationResults">;
    contentHash: string;
    error?: string;
    result?: ModerationResult;
  },
  null
>("moderationRecords:finish");

const category = v.union(
  v.literal("harassment"),
  v.literal("hate_speech"),
  v.literal("profanity"),
  v.literal("threat"),
  v.literal("spam"),
  v.literal("none"),
);

const moderationResult = v.object({
  isViolation: v.boolean(),
  category,
  severity: v.union(v.literal("low"), v.literal("medium"), v.literal("high")),
  confidence: v.number(),
  explanation: v.string(),
  evidence: v.array(v.string()),
  requiresHumanReview: v.boolean(),
});

const moderationOutcome = v.union(
  v.object({
    ok: v.literal(true),
    result: moderationResult,
  }),
  v.object({
    ok: v.literal(false),
    error: v.string(),
  }),
);

const moderationContext = v.object({
  channelName: v.optional(v.string()),
  authorName: v.optional(v.string()),
  authorRole: v.optional(v.union(v.literal("admin"), v.literal("member"))),
  recentMessages: v.optional(
    v.array(
      v.object({
        authorName: v.string(),
        body: v.string(),
      }),
    ),
  ),
});

export const run = internalAction({
  args: {
    content: v.string(),
    context: v.optional(moderationContext),
  },
  returns: moderationOutcome,
  handler: async (_ctx, args) => {
    return moderateMessage(args);
  },
});

export const runOnMessage = internalAction({
  args: {
    messageId: v.id("messages"),
    contentHash: v.optional(v.string()),
  },
  returns: moderationOutcome,
  handler: async (ctx, args) => {
    if (!args.contentHash) {
      const request = await ctx.runQuery(getForMessage, {
        messageId: args.messageId,
      });
      if (!request) {
        return { ok: false as const, error: "Message not found" };
      }
      return moderateMessage(request);
    }

    const claimResult = await ctx.runMutation(claim, {
      messageId: args.messageId,
      contentHash: args.contentHash,
    });

    if (claimResult.state === "done" || claimResult.state === "running") {
      return {
        ok: false as const,
        error:
          claimResult.state === "running"
            ? "Moderation is already running"
            : "Moderation already finished",
      };
    }

    if (claimResult.state !== "claimed") {
      const error =
        claimResult.state === "deleted"
          ? "Message was deleted before moderation"
          : claimResult.state === "stale"
            ? "Message changed before moderation finished"
            : "Moderation record not found";
      if ("resultId" in claimResult) {
        await ctx.runMutation(finish, {
          resultId: claimResult.resultId,
          contentHash: args.contentHash,
          error,
        });
      }
      return { ok: false as const, error };
    }

    const request = await ctx.runQuery(getForMessage, {
      messageId: args.messageId,
    });
    if (!request) {
      await ctx.runMutation(finish, {
        resultId: claimResult.resultId,
        contentHash: args.contentHash,
        error: "Message was deleted before moderation",
      });
      return {
        ok: false as const,
        error: "Message was deleted before moderation",
      };
    }

    try {
      const outcome = await moderateMessage(request);
      await ctx.runMutation(finish, {
        resultId: claimResult.resultId,
        contentHash: args.contentHash,
        ...(outcome.ok ? { result: outcome.result } : { error: outcome.error }),
      });
      return outcome;
    } catch (error) {
      const message =
        error instanceof Error && error.message.trim()
          ? error.message.replace(/\s+/g, " ").slice(0, 300)
          : "Moderation failed";
      const safe = /api[_ -]?key|authorization|bearer /i.test(message)
        ? "Moderation provider request failed"
        : message;
      await ctx.runMutation(finish, {
        resultId: claimResult.resultId,
        contentHash: args.contentHash,
        error: safe,
      });
      return { ok: false as const, error: safe };
    }
  },
});
