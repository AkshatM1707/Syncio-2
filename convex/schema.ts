import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

const schema = defineSchema({
  users: defineTable({
    name: v.string(),
    // this the Clerk ID, stored in the subject JWT field
    externalId: v.string(),
    imageUrl: v.optional(v.string()),
    email: v.optional(v.string()),
  }).index("byExternalId", ["externalId"]),

  workspaces: defineTable({
    name: v.string(),
    userId: v.id("users"),
    joinCode: v.string(),
  }),
  members: defineTable({
    userId: v.id("users"),
    workspaceId: v.id("workspaces"),
    role: v.union(v.literal("admin"), v.literal("member")),
  })
    .index("by_user_id", ["userId"])
    .index("by_workspace_id", ["workspaceId"])
    .index("by_workspace_id_user_id", ["workspaceId", "userId"]),
  channels: defineTable({
    name: v.string(),
    workspaceId: v.id("workspaces"),
  }).index("by_workspace_id", ["workspaceId"]),
  conversations: defineTable({
    workspaceId: v.id("workspaces"),
    memberOneId: v.id("members"),
    memberTwoId: v.id("members"),
  })
    .index("by_workspace_id", ["workspaceId"])
    .index("by_workspace_id_member_one_id_member_two_id", [
      "workspaceId",
      "memberOneId",
      "memberTwoId",
    ]),
  messages: defineTable({
    body: v.string(),
    image: v.optional(v.id("_storage")),
    memberId: v.id("members"),
    workspaceId: v.id("workspaces"),
    channelId: v.optional(v.id("channels")),
    parentMessageId: v.optional(v.id("messages")),
    conversationId: v.optional(v.id("conversations")),
    updatedAt: v.optional(v.number()),
  })
    .index("by_workspace_id", ["workspaceId"])
    .index("by_member_id", ["memberId"])
    .index("by_channel_id", ["channelId"])
    .index("by_conversation_id", ["conversationId"])
    .index("by_parent_message_id", ["parentMessageId"])
    .index("by_channel_id_parent_message_id_conversation_id", [
      "channelId",
      "parentMessageId",
      "conversationId",
    ]),
  moderationResults: defineTable({
    messageId: v.id("messages"),
    workspaceId: v.id("workspaces"),
    contentHash: v.string(),
    messageVersion: v.number(),
    senderId: v.id("members"),
    category: v.optional(
      v.union(
        v.literal("harassment"),
        v.literal("hate_speech"),
        v.literal("profanity"),
        v.literal("threat"),
        v.literal("spam"),
        v.literal("none"),
      ),
    ),
    severity: v.optional(
      v.union(v.literal("low"), v.literal("medium"), v.literal("high")),
    ),
    confidence: v.optional(v.number()),
    explanation: v.optional(v.string()),
    evidence: v.optional(v.array(v.string())),
    requiresHumanReview: v.boolean(),
    isViolation: v.optional(v.boolean()),
    status: v.union(
      v.literal("pending"),
      v.literal("recorded"),
      v.literal("reviewed"),
      v.literal("dismissed"),
      v.literal("actioned"),
      v.literal("failed"),
    ),
    reviewedBy: v.optional(v.id("members")),
    reviewedAt: v.optional(v.number()),
    claimedAt: v.optional(v.number()),
    createdAt: v.number(),
    error: v.optional(v.string()),
  })
    .index("by_message_id_and_content_hash", ["messageId", "contentHash"])
    .index("by_workspace_id", ["workspaceId"])
    .index("by_sender_id", ["senderId"]),
  reactions: defineTable({
    workspaceId: v.id("workspaces"),
    messageId: v.id("messages"),
    memberId: v.id("members"),
    value: v.string(),
  })
    .index("by_workspace_id", ["workspaceId"])
    .index("by_message_id", ["messageId"])
    .index("by_member_id", ["memberId"]),
});

export default schema;
