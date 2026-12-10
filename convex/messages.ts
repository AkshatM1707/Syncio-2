import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getCurrentUser } from "./users";

const EMPTY_BODIES = new Set(["", "<p></p>", "<p><br></p>"]);

function normalizeBody(body: string) {
  const trimmed = body.trim();
  return EMPTY_BODIES.has(trimmed) ? "" : trimmed;
}

export const list = query({
  args: { channelId: v.id("channels") },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) return [];

    const channel = await ctx.db.get(args.channelId);
    if (!channel) return [];

    const member = await ctx.db
      .query("members")
      .withIndex("by_workspace_id_user_id", (q) =>
        q.eq("workspaceId", channel.workspaceId).eq("userId", user._id)
      )
      .unique();
    if (!member) return [];

    const messages = await ctx.db
      .query("messages")
      .withIndex("by_channel_id", (q) => q.eq("channelId", args.channelId))
      .collect();

    const visible = messages
      .filter((message) => message.parentMessageId === undefined)
      .sort((a, b) => a._creationTime - b._creationTime);

    const results = [];
    for (const message of visible) {
      const authorMember = await ctx.db.get(message.memberId);
      const author = authorMember ? await ctx.db.get(authorMember.userId) : null;
      const image = message.image ? await ctx.storage.getUrl(message.image) : null;

      results.push({
        _id: message._id,
        _creationTime: message._creationTime,
        body: message.body,
        image,
        memberId: message.memberId,
        user: {
          name: author?.name ?? "Member",
          imageUrl: author?.imageUrl,
        },
      });
    }

    return results;
  },
});

export const create = mutation({
  args: {
    body: v.string(),
    image: v.optional(v.id("_storage")),
    workspaceId: v.id("workspaces"),
    channelId: v.id("channels"),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) {
      throw new Error("Unauthorized");
    }

    const member = await ctx.db
      .query("members")
      .withIndex("by_workspace_id_user_id", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("userId", user._id)
      )
      .unique();
    if (!member) {
      throw new Error("Unauthorized");
    }

    const channel = await ctx.db.get(args.channelId);
    if (!channel || channel.workspaceId !== args.workspaceId) {
      throw new Error("Channel not found");
    }

    const body = normalizeBody(args.body);
    if (!body && !args.image) {
      throw new Error("Message is required");
    }

    if (args.image) {
      const file = await ctx.storage.getMetadata(args.image);
      if (!file?.contentType?.startsWith("image/")) {
        throw new Error("Attachment must be an image");
      }
    }

    return await ctx.db.insert("messages", {
      body,
      image: args.image,
      memberId: member._id,
      workspaceId: args.workspaceId,
      channelId: args.channelId,
    });
  },
});
