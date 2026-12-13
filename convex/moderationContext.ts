import { v } from "convex/values";

import type { Doc } from "./_generated/dataModel";
import { internalQuery, type QueryCtx } from "./_generated/server";
import { messageToPlainText } from "./ai/messageText";

const RECENT_MESSAGE_LIMIT = 6;

async function authorName(
  ctx: QueryCtx,
  memberId: Doc<"messages">["memberId"],
) {
  const member = await ctx.db.get(memberId);
  if (!member) return "Member";
  const user = await ctx.db.get(member.userId);
  return user?.name?.trim() || "Member";
}

async function recentMessages(ctx: QueryCtx, message: Doc<"messages">) {
  const rows = message.channelId
    ? await ctx.db
        .query("messages")
        .withIndex("by_channel_id", (q) => q.eq("channelId", message.channelId))
        .order("desc")
        .take(24)
    : message.conversationId
      ? await ctx.db
          .query("messages")
          .withIndex("by_conversation_id", (q) =>
            q.eq("conversationId", message.conversationId),
          )
          .order("desc")
          .take(24)
      : [];

  const earlier = rows.filter(
    (row) =>
      row._id !== message._id &&
      row.parentMessageId === message.parentMessageId &&
      row._creationTime < message._creationTime,
  );

  const selected = earlier.slice(0, RECENT_MESSAGE_LIMIT).reverse();
  const prepared = [];

  for (const row of selected) {
    const body = messageToPlainText(row.body).slice(0, 500);
    if (!body) continue;
    prepared.push({
      authorName: (await authorName(ctx, row.memberId)).slice(0, 80),
      body,
    });
  }

  return prepared;
}

export const getForMessage = internalQuery({
  args: { messageId: v.id("messages") },
  handler: async (ctx, args) => {
    const message = await ctx.db.get(args.messageId);
    if (!message) return null;

    const member = await ctx.db.get(message.memberId);
    const channel = message.channelId
      ? await ctx.db.get(message.channelId)
      : null;
    const recent = await recentMessages(ctx, message);

    return {
      content: messageToPlainText(message.body),
      context: {
        channelName: channel?.name,
        authorName: member
          ? await authorName(ctx, message.memberId)
          : undefined,
        authorRole: member?.role,
        recentMessages: recent.length > 0 ? recent : undefined,
      },
    };
  },
});
