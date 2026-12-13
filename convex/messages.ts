import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";

import { Doc, Id } from "./_generated/dataModel";
import { MutationCtx, mutation, query, QueryCtx } from "./_generated/server";
import { enqueueModeration } from "./moderationRecords";
import { getCurrentUser } from "./users";

const EMPTY_BODIES = new Set(["", "<p></p>", "<p><br></p>"]);

function normalizeBody(body: string) {
  const trimmed = body.trim();
  return EMPTY_BODIES.has(trimmed) ? "" : trimmed;
}

function omitMemberId<T extends { memberId: Id<"members"> }>(reaction: T) {
  const rest = { ...reaction } as Omit<T, "memberId"> & {
    memberId?: Id<"members">;
  };
  delete rest.memberId;
  return rest;
}

const populateThread = async (ctx: QueryCtx, messageId: Id<"messages">) => {
  const messages = await ctx.db
    .query("messages")
    .withIndex("by_parent_message_id", (q) =>
      q.eq("parentMessageId", messageId),
    )
    .collect();

  if (messages.length === 0) {
    return {
      count: 0,
      image: undefined,
      timeStamp: 0,
      name: "",
    };
  }

  const lastMessage = messages.at(-1)!;
  const lastMessageMember = await populateMember(ctx, lastMessage.memberId);

  if (!lastMessageMember) {
    return {
      count: messages.length,
      image: undefined,
      timeStamp: 0,
      name: "",
    };
  }

  const lastMessageUser = await populateUser(ctx, lastMessageMember.userId);

  return {
    count: messages.length,
    image: lastMessageUser?.imageUrl,
    timeStamp: lastMessage._creationTime,
    name: lastMessageUser?.name,
  };
};

const populateReactions = (ctx: QueryCtx, messageId: Id<"messages">) => {
  return ctx.db
    .query("reactions")
    .withIndex("by_message_id", (q) => q.eq("messageId", messageId))
    .collect();
};

const getGroupedReactions = async (
  ctx: QueryCtx,
  messageId: Id<"messages">,
) => {
  const reactions = await populateReactions(ctx, messageId);
  const grouped = new Map<
    string,
    {
      value: string;
      count: number;
      memberIds: Id<"members">[];
      names: string[];
    }
  >();

  for (const reaction of reactions) {
    const member = await populateMember(ctx, reaction.memberId);
    const user = member ? await populateUser(ctx, member.userId) : null;
    const name = user?.name ?? "Member";
    const existing = grouped.get(reaction.value);

    if (existing) {
      existing.count += 1;
      if (!existing.memberIds.includes(reaction.memberId)) {
        existing.memberIds.push(reaction.memberId);
        existing.names.push(name);
      }
    } else {
      grouped.set(reaction.value, {
        value: reaction.value,
        count: 1,
        memberIds: [reaction.memberId],
        names: [name],
      });
    }
  }

  return Array.from(grouped.values());
};

const enrichMessage = async (ctx: QueryCtx, message: Doc<"messages">) => {
  const authorMember = await populateMember(ctx, message.memberId);
  const author = authorMember
    ? await populateUser(ctx, authorMember.userId)
    : null;
  const image = message.image ? await ctx.storage.getUrl(message.image) : null;
  const reactions = await getGroupedReactions(ctx, message._id);
  const thread = await populateThread(ctx, message._id);

  return {
    _id: message._id,
    _creationTime: message._creationTime,
    body: message.body,
    image,
    memberId: message.memberId,
    channelId: message.channelId,
    conversationId: message.conversationId,
    parentMessageId: message.parentMessageId,
    updatedAt: message.updatedAt,
    user: {
      name: author?.name ?? "Member",
      imageUrl: author?.imageUrl,
    },
    reactions,
    threadCount: thread.count,
    threadImage: thread.image,
    threadTimestamp: thread.timeStamp,
    threadName: thread.name,
  };
};

const removeReactions = async (ctx: MutationCtx, messageId: Id<"messages">) => {
  const reactions = await ctx.db
    .query("reactions")
    .withIndex("by_message_id", (q) => q.eq("messageId", messageId))
    .collect();

  for (const reaction of reactions) {
    await ctx.db.delete(reaction._id);
  }
};

const populateUser = (ctx: QueryCtx, userId: Id<"users">) => {
  return ctx.db.get(userId);
};

const populateMember = (ctx: QueryCtx, memberId: Id<"members">) => {
  return ctx.db.get(memberId);
};

const getMember = async (
  ctx: QueryCtx,
  workspaceId: Id<"workspaces">,
  userId: Id<"users">,
) => {
  return ctx.db
    .query("members")
    .withIndex("by_workspace_id_user_id", (q) =>
      q.eq("workspaceId", workspaceId).eq("userId", userId),
    )
    .unique();
};

export const list = query({
  args: {
    channelId: v.id("channels"),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    const channel = user ? await ctx.db.get(args.channelId) : null;
    const member =
      user && channel
        ? await getMember(ctx, channel.workspaceId, user._id)
        : null;

    if (!user || !channel || !member) {
      return {
        page: [],
        isDone: true,
        continueCursor: "",
      };
    }

    const result = await ctx.db
      .query("messages")
      .withIndex("by_channel_id_parent_message_id_conversation_id", (q) =>
        q
          .eq("channelId", args.channelId)
          .eq("parentMessageId", undefined)
          .eq("conversationId", undefined),
      )
      .order("desc")
      .paginate(args.paginationOpts);

    return {
      ...result,
      page: await Promise.all(
        result.page.map((message) => enrichMessage(ctx, message)),
      ),
    };
  },
});

export const listByConversation = query({
  args: {
    conversationId: v.id("conversations"),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    const conversation = user ? await ctx.db.get(args.conversationId) : null;
    const member =
      user && conversation
        ? await getMember(ctx, conversation.workspaceId, user._id)
        : null;

    const isParticipant =
      !!member &&
      !!conversation &&
      (conversation.memberOneId === member._id ||
        conversation.memberTwoId === member._id);

    if (!user || !conversation || !isParticipant) {
      return {
        page: [],
        isDone: true,
        continueCursor: "",
      };
    }

    const result = await ctx.db
      .query("messages")
      .withIndex("by_channel_id_parent_message_id_conversation_id", (q) =>
        q
          .eq("channelId", undefined)
          .eq("parentMessageId", undefined)
          .eq("conversationId", args.conversationId),
      )
      .order("desc")
      .paginate(args.paginationOpts);

    return {
      ...result,
      page: await Promise.all(
        result.page.map((message) => enrichMessage(ctx, message)),
      ),
    };
  },
});

export const getOne = query({
  args: { id: v.id("messages") },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) return null;

    const message = await ctx.db.get(args.id);
    if (!message) return null;

    const member = await getMember(ctx, message.workspaceId, user._id);
    if (!member) return null;

    return enrichMessage(ctx, message);
  },
});

export const listThreads = query({
  args: { workspaceId: v.id("workspaces") },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) return [];

    const member = await getMember(ctx, args.workspaceId, user._id);
    if (!member) return [];

    const messages = await ctx.db
      .query("messages")
      .withIndex("by_workspace_id", (q) =>
        q.eq("workspaceId", args.workspaceId),
      )
      .collect();

    const repliesByParent = new Map<
      Id<"messages">,
      { count: number; latest: Doc<"messages"> }
    >();

    for (const message of messages) {
      if (!message.parentMessageId) continue;
      const existing = repliesByParent.get(message.parentMessageId);
      if (!existing) {
        repliesByParent.set(message.parentMessageId, {
          count: 1,
          latest: message,
        });
      } else {
        existing.count += 1;
        if (message._creationTime > existing.latest._creationTime) {
          existing.latest = message;
        }
      }
    }

    const threads = [];

    for (const [parentId, meta] of repliesByParent) {
      const parent = await ctx.db.get(parentId);
      if (
        !parent ||
        parent.workspaceId !== args.workspaceId ||
        parent.parentMessageId
      ) {
        continue;
      }

      let channelId: Id<"channels"> | null = null;
      let otherMemberId: Id<"members"> | null = null;
      let locationLabel = "";
      let locationImageUrl: string | null = null;

      if (parent.channelId) {
        const channel = await ctx.db.get(parent.channelId);
        if (!channel || channel.workspaceId !== args.workspaceId) continue;
        channelId = channel._id;
        locationLabel = channel.name;
      } else if (parent.conversationId) {
        const conversation = await ctx.db.get(parent.conversationId);
        if (!conversation || conversation.workspaceId !== args.workspaceId)
          continue;
        const isParticipant =
          conversation.memberOneId === member._id ||
          conversation.memberTwoId === member._id;
        if (!isParticipant) continue;

        const otherId =
          conversation.memberOneId === member._id
            ? conversation.memberTwoId
            : conversation.memberOneId;
        const otherMember = await populateMember(ctx, otherId);
        const otherUser = otherMember
          ? await populateUser(ctx, otherMember.userId)
          : null;
        otherMemberId = otherId;
        locationLabel = otherUser?.name ?? "Direct message";
        locationImageUrl = otherUser?.imageUrl ?? null;
      } else {
        continue;
      }

      const authorMember = await populateMember(ctx, parent.memberId);
      const author = authorMember
        ? await populateUser(ctx, authorMember.userId)
        : null;
      const latestMember = await populateMember(ctx, meta.latest.memberId);
      const latestUser = latestMember
        ? await populateUser(ctx, latestMember.userId)
        : null;
      const image = parent.image
        ? await ctx.storage.getUrl(parent.image)
        : null;

      threads.push({
        _id: parent._id,
        body: parent.body,
        image,
        channelId,
        otherMemberId,
        locationLabel,
        locationImageUrl,
        user: {
          name: author?.name ?? "Member",
          imageUrl: author?.imageUrl,
        },
        threadCount: meta.count,
        threadName: latestUser?.name ?? "",
        threadTimestamp: meta.latest._creationTime,
      });
    }

    threads.sort((a, b) => b.threadTimestamp - a.threadTimestamp);
    return threads;
  },
});

export const listReplies = query({
  args: { parentMessageId: v.id("messages") },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) return [];

    const parent = await ctx.db.get(args.parentMessageId);
    if (!parent) return [];

    const member = await getMember(ctx, parent.workspaceId, user._id);
    if (!member) return [];

    const replies = await ctx.db
      .query("messages")
      .withIndex("by_parent_message_id", (q) =>
        q.eq("parentMessageId", args.parentMessageId),
      )
      .collect();

    replies.sort((a, b) => a._creationTime - b._creationTime);

    const results = [];
    for (const reply of replies) {
      results.push(await enrichMessage(ctx, reply));
    }

    return results;
  },
});

export const update = mutation({
  args: {
    id: v.id("messages"),
    body: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);

    if (!user) {
      throw new Error("Unauthorized");
    }

    const message = await ctx.db.get(args.id);

    if (!message) {
      throw new Error("Message not found");
    }

    const member = await getMember(ctx, message.workspaceId, user._id);

    if (!member || member._id !== message.memberId) {
      throw new Error("Unauthorized");
    }

    const body = normalizeBody(args.body);
    if (!body && !message.image) {
      throw new Error("Message is required");
    }

    const updatedAt = Date.now();
    await ctx.db.patch(args.id, {
      body,
      updatedAt,
    });

    const updated = await ctx.db.get(args.id);
    if (updated) await enqueueModeration(ctx, updated);

    return args.id;
  },
});

export const remove = mutation({
  args: {
    id: v.id("messages"),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);

    if (!user) {
      throw new Error("Unauthorized");
    }

    const message = await ctx.db.get(args.id);

    if (!message) {
      throw new Error("Message not found");
    }

    const member = await getMember(ctx, message.workspaceId, user._id);

    if (!member || member._id !== message.memberId) {
      throw new Error("Unauthorized");
    }

    const replies = await ctx.db
      .query("messages")
      .withIndex("by_parent_message_id", (q) =>
        q.eq("parentMessageId", args.id),
      )
      .collect();

    for (const reply of replies) {
      await removeReactions(ctx, reply._id);
      await ctx.db.delete(reply._id);
    }

    await removeReactions(ctx, args.id);
    await ctx.db.delete(args.id);

    return args.id;
  },
});

export const get = query({
  args: {
    channelId: v.optional(v.id("channels")),
    conversationId: v.optional(v.id("conversations")),
    parentMessageId: v.optional(v.id("messages")),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);

    if (!user) {
      throw new Error("Unauthorized");
    }

    let conversationId = args.conversationId;

    if (!args.conversationId && !args.channelId && args.parentMessageId) {
      const parentMessage = await ctx.db.get(args.parentMessageId);

      if (!parentMessage) {
        throw new Error("Parent message not found");
      }

      conversationId = parentMessage.conversationId;
    }

    const workspaceId = await resolveWorkspaceId(ctx, {
      channelId: args.channelId,
      conversationId,
      parentMessageId: args.parentMessageId,
    });

    const member = await getMember(ctx, workspaceId, user._id);

    if (!member) {
      throw new Error("Unauthorized");
    }

    if (conversationId) {
      const conversation = await ctx.db.get(conversationId);
      if (
        !conversation ||
        (conversation.memberOneId !== member._id &&
          conversation.memberTwoId !== member._id)
      ) {
        throw new Error("Unauthorized");
      }
    }

    const result = await ctx.db
      .query("messages")
      .withIndex("by_channel_id_parent_message_id_conversation_id", (q) =>
        q
          .eq("channelId", args.channelId)
          .eq("parentMessageId", args.parentMessageId)
          .eq("conversationId", conversationId),
      )
      .order("desc")
      .paginate(args.paginationOpts);

    return {
      ...result,

      page: (
        await Promise.all(
          result.page.map(async (message) => {
            const messageMember = await populateMember(ctx, message.memberId);
            const messageUser = messageMember
              ? await populateUser(ctx, messageMember.userId)
              : null;

            if (!messageMember || !messageUser) {
              return null;
            }

            const reactions = await populateReactions(ctx, message._id);
            const thread = await populateThread(ctx, message._id);
            const image = message.image
              ? await ctx.storage.getUrl(message.image)
              : undefined;

            const reactionsWithCounts = reactions.map((reaction) => {
              return {
                ...reaction,
                count: reactions.filter((r) => r.value === reaction.value)
                  .length,
              };
            });

            const dedupedReactions = reactionsWithCounts.reduce(
              (acc, reaction) => {
                const existingReaction = acc.find(
                  (r) => r.value === reaction.value,
                );

                if (existingReaction) {
                  existingReaction.memberIds = Array.from(
                    new Set([...existingReaction.memberIds, reaction.memberId]),
                  );
                } else {
                  acc.push({ ...reaction, memberIds: [reaction.memberId] });
                }
                return acc;
              },
              [] as (Doc<"reactions"> & {
                count: number;
                memberIds: Id<"members">[];
              })[],
            );

            const reactionsWithoutMemberId = dedupedReactions.map((reaction) =>
              omitMemberId(reaction),
            );

            return {
              ...message,
              image,
              member: messageMember,
              user: messageUser,
              reactions: reactionsWithoutMemberId,
              threadCount: thread.count,
              threadImage: thread.image,
              threadTimestamp: thread.timeStamp,
              threadName: thread.name,
            };
          }),
        )
      ).filter((message) => message !== null),
    };
  },
});

export const getById = query({
  args: {
    id: v.id("messages"),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);

    if (!user) {
      return null;
    }

    const message = await ctx.db.get(args.id);

    if (!message) return null;

    const currentMember = await getMember(ctx, message.workspaceId, user._id);

    if (!currentMember) {
      return null;
    }

    const member = await populateMember(ctx, message.memberId);

    if (!member) return null;

    const messageUser = await populateUser(ctx, member.userId);

    if (!messageUser) return null;

    const reactions = await populateReactions(ctx, args.id);

    const reactionsWithCounts = reactions.map((reaction) => {
      return {
        ...reaction,
        count: reactions.filter((r) => r.value === reaction.value).length,
      };
    });

    const dedupedReactions = reactionsWithCounts.reduce(
      (acc, reaction) => {
        const existingReaction = acc.find((r) => r.value === reaction.value);

        if (existingReaction) {
          existingReaction.memberIds = Array.from(
            new Set([...existingReaction.memberIds, reaction.memberId]),
          );
        } else {
          acc.push({ ...reaction, memberIds: [reaction.memberId] });
        }
        return acc;
      },
      [] as (Doc<"reactions"> & {
        count: number;
        memberIds: Id<"members">[];
      })[],
    );

    const reactionsWithoutMemberId = dedupedReactions.map((reaction) =>
      omitMemberId(reaction),
    );

    return {
      ...message,
      image: message.image
        ? await ctx.storage.getUrl(message.image)
        : undefined,
      user: messageUser,
      member,
      reactions: reactionsWithoutMemberId,
    };
  },
});

export const create = mutation({
  args: {
    body: v.string(),
    image: v.optional(v.id("_storage")),
    workspaceId: v.id("workspaces"),
    channelId: v.optional(v.id("channels")),
    conversationId: v.optional(v.id("conversations")),
    parentMessageId: v.optional(v.id("messages")),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);

    if (!user) {
      throw new Error("Unauthorized");
    }

    const member = await getMember(ctx, args.workspaceId, user._id);

    if (!member) {
      throw new Error("Unauthorized");
    }

    let conversationId = args.conversationId;

    // Only possible if we are replying in a thread in a 1:1 conversation
    if (!args.conversationId && !args.channelId && args.parentMessageId) {
      const parentMessage = await ctx.db.get(args.parentMessageId);

      if (!parentMessage) {
        throw new Error("Parent message not found");
      }

      conversationId = parentMessage.conversationId;
    }

    if (!args.channelId && !conversationId && !args.parentMessageId) {
      throw new Error("Channel, conversation, or parent message is required");
    }

    if (args.channelId) {
      const channel = await ctx.db.get(args.channelId);
      if (!channel || channel.workspaceId !== args.workspaceId) {
        throw new Error("Channel not found");
      }
    }

    if (conversationId) {
      const conversation = await ctx.db.get(conversationId);
      if (
        !conversation ||
        conversation.workspaceId !== args.workspaceId ||
        (conversation.memberOneId !== member._id &&
          conversation.memberTwoId !== member._id)
      ) {
        throw new Error("Unauthorized");
      }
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

    const messageId = await ctx.db.insert("messages", {
      memberId: member._id,
      body,
      image: args.image,
      channelId: args.channelId,
      workspaceId: args.workspaceId,
      parentMessageId: args.parentMessageId,
      conversationId,
    });

    const message = await ctx.db.get(messageId);
    if (message) await enqueueModeration(ctx, message);

    return messageId;
  },
});

async function resolveWorkspaceId(
  ctx: QueryCtx,
  args: {
    channelId?: Id<"channels">;
    conversationId?: Id<"conversations">;
    parentMessageId?: Id<"messages">;
  },
) {
  if (args.channelId) {
    const channel = await ctx.db.get(args.channelId);
    if (!channel) {
      throw new Error("Channel not found");
    }
    return channel.workspaceId;
  }

  if (args.conversationId) {
    const conversation = await ctx.db.get(args.conversationId);
    if (!conversation) {
      throw new Error("Conversation not found");
    }
    return conversation.workspaceId;
  }

  if (args.parentMessageId) {
    const parentMessage = await ctx.db.get(args.parentMessageId);
    if (!parentMessage) {
      throw new Error("Parent message not found");
    }
    return parentMessage.workspaceId;
  }

  throw new Error("Channel, conversation, or parent message is required");
}
