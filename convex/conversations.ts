import { v } from "convex/values";

import { Id } from "./_generated/dataModel";
import { mutation, QueryCtx } from "./_generated/server";
import { getCurrentUser } from "./users";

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

function canonicalMemberIds(a: Id<"members">, b: Id<"members">) {
  return a < b ? ([a, b] as const) : ([b, a] as const);
}

export const getOrCreate = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    memberId: v.id("members"),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) {
      throw new Error("Unauthorized");
    }

    const currentMember = await getMember(ctx, args.workspaceId, user._id);
    if (!currentMember) {
      throw new Error("Unauthorized");
    }

    const otherMember = await ctx.db.get(args.memberId);
    if (!otherMember || otherMember.workspaceId !== args.workspaceId) {
      throw new Error("Member not found");
    }

    const [memberOneId, memberTwoId] = canonicalMemberIds(
      currentMember._id,
      otherMember._id,
    );

    const existing = await ctx.db
      .query("conversations")
      .withIndex("by_workspace_id_member_one_id_member_two_id", (q) =>
        q
          .eq("workspaceId", args.workspaceId)
          .eq("memberOneId", memberOneId)
          .eq("memberTwoId", memberTwoId),
      )
      .unique();

    if (existing) {
      return existing._id;
    }

    if (memberOneId !== memberTwoId) {
      const swapped = await ctx.db
        .query("conversations")
        .withIndex("by_workspace_id_member_one_id_member_two_id", (q) =>
          q
            .eq("workspaceId", args.workspaceId)
            .eq("memberOneId", memberTwoId)
            .eq("memberTwoId", memberOneId),
        )
        .unique();

      if (swapped) {
        return swapped._id;
      }
    }

    return await ctx.db.insert("conversations", {
      workspaceId: args.workspaceId,
      memberOneId,
      memberTwoId,
    });
  },
});
