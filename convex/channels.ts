import { v } from "convex/values";
import { mutation, query, QueryCtx } from "./_generated/server";
import { Id } from "./_generated/dataModel";

async function getMember(ctx: QueryCtx, workspaceId: Id<"workspaces">) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    return null;
  }

  const user = await ctx.db
    .query("users")
    .withIndex("byExternalId", (q) => q.eq("externalId", identity.subject))
    .unique();

  if (!user) {
    return null;
  }

  return await ctx.db
    .query("members")
    .withIndex("by_workspace_id_user_id", (q) =>
      q.eq("workspaceId", workspaceId).eq("userId", user._id),
    )
    .unique();
}

async function getMemberOrThrow(ctx: QueryCtx, workspaceId: Id<"workspaces">) {
  const member = await getMember(ctx, workspaceId);
  if (!member) {
    throw new Error("Unauthorized");
  }
  return member;
}

function normalizeChannelName(name: string) {
  return name.replace(/^#+/, "").trim();
}

export const get = query({
  args: { workspaceId: v.id("workspaces") },
  handler: async (ctx, args) => {
    const member = await getMember(ctx, args.workspaceId);
    if (!member) {
      return [];
    }

    return await ctx.db
      .query("channels")
      .withIndex("by_workspace_id", (q) =>
        q.eq("workspaceId", args.workspaceId),
      )
      .collect();
  },
});

export const getById = query({
  args: { id: v.id("channels") },
  handler: async (ctx, args) => {
    const channel = await ctx.db.get(args.id);
    if (!channel) {
      return null;
    }

    const member = await getMember(ctx, channel.workspaceId);
    if (!member) {
      return null;
    }

    return channel;
  },
});

export const create = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    name: v.string(),
  },
  handler: async (ctx, args) => {
    const member = await getMemberOrThrow(ctx, args.workspaceId);
    if (member.role !== "admin") {
      throw new Error("Only admins can create channels");
    }

    const name = normalizeChannelName(args.name);
    if (name.length < 1) {
      throw new Error("Channel name is required");
    }

    const existing = await ctx.db
      .query("channels")
      .withIndex("by_workspace_id", (q) =>
        q.eq("workspaceId", args.workspaceId),
      )
      .collect();

    const duplicate = existing.find(
      (channel) => channel.name.toLowerCase() === name.toLowerCase(),
    );
    if (duplicate) {
      throw new Error("A channel with this name already exists");
    }

    return await ctx.db.insert("channels", {
      name,
      workspaceId: args.workspaceId,
    });
  },
});

export const update = mutation({
  args: {
    id: v.id("channels"),
    name: v.string(),
  },
  handler: async (ctx, args) => {
    const channel = await ctx.db.get(args.id);
    if (!channel) {
      throw new Error("Channel not found");
    }

    const member = await getMemberOrThrow(ctx, channel.workspaceId);
    if (member.role !== "admin") {
      throw new Error("Only admins can rename channels");
    }

    const name = normalizeChannelName(args.name);
    if (name.length < 1) {
      throw new Error("Channel name is required");
    }

    const existing = await ctx.db
      .query("channels")
      .withIndex("by_workspace_id", (q) =>
        q.eq("workspaceId", channel.workspaceId),
      )
      .collect();

    const duplicate = existing.find(
      (item) =>
        item._id !== args.id && item.name.toLowerCase() === name.toLowerCase(),
    );
    if (duplicate) {
      throw new Error("A channel with this name already exists");
    }

    await ctx.db.patch(args.id, { name });
    return args.id;
  },
});

export const remove = mutation({
  args: {
    id: v.id("channels"),
  },
  handler: async (ctx, args) => {
    const channel = await ctx.db.get(args.id);
    if (!channel) {
      throw new Error("Channel not found");
    }

    const member = await getMemberOrThrow(ctx, channel.workspaceId);
    if (member.role !== "admin") {
      throw new Error("Only admins can delete channels");
    }

    const messages = await ctx.db
      .query("messages")
      .withIndex("by_channel_id", (q) => q.eq("channelId", args.id))
      .collect();

    for (const message of messages) {
      const reactions = await ctx.db
        .query("reactions")
        .withIndex("by_message_id", (q) => q.eq("messageId", message._id))
        .collect();

      for (const reaction of reactions) {
        await ctx.db.delete(reaction._id);
      }

      await ctx.db.delete(message._id);
    }

    await ctx.db.delete(args.id);
    return args.id;
  },
});
