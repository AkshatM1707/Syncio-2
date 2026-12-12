import {
  internalMutation,
  mutation,
  query,
  QueryCtx,
} from "./_generated/server";
import { UserJSON } from "@clerk/backend";
import { v, Validator } from "convex/values";

function cleanNamePart(value: string | null | undefined) {
  const trimmed = value?.trim() ?? "";
  if (!trimmed || trimmed.toLowerCase() === "null") return "";
  return trimmed;
}

function isPlaceholderName(name: string) {
  return /^null(\s+null)?$/i.test(name.trim());
}

export function primaryEmailFromClerk(data: UserJSON) {
  const primary =
    data.email_addresses.find(
      (email) => email.id === data.primary_email_address_id,
    ) ?? data.email_addresses[0];
  return cleanEmail(primary?.email_address);
}

function cleanEmail(value: string | null | undefined) {
  const trimmed = value?.trim().toLowerCase() ?? "";
  if (!trimmed || !trimmed.includes("@") || trimmed.length > 320)
    return undefined;
  return trimmed;
}

export function displayNameFromClerk(data: UserJSON) {
  const direct = [cleanNamePart(data.first_name), cleanNamePart(data.last_name)]
    .filter(Boolean)
    .join(" ");
  if (direct) return direct;

  const fromExternalAccount = data.external_accounts
    ?.map((account) =>
      [cleanNamePart(account.first_name), cleanNamePart(account.last_name)]
        .filter(Boolean)
        .join(" "),
    )
    .find(Boolean);
  if (fromExternalAccount) return fromExternalAccount;

  const username = cleanNamePart(data.username);
  if (username) return username;

  const emailName = primaryEmailFromClerk(data)?.split("@")[0]?.trim();
  if (emailName) return emailName;

  return "Member";
}

function imageFromClerk(data: UserJSON) {
  const ownImage = data.image_url?.trim();
  if (ownImage) return ownImage;

  const externalImage = data.external_accounts
    ?.map((account) => account.image_url?.trim())
    .find(Boolean);
  return externalImage || undefined;
}

function cleanImageUrl(value: string | undefined) {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) return undefined;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
    return trimmed;
  } catch {
    return undefined;
  }
}

export const current = query({
  args: {},
  handler: async (ctx) => {
    return await getCurrentUser(ctx);
  },
});

export const syncCurrent = mutation({
  args: {
    name: v.string(),
    imageUrl: v.optional(v.string()),
    email: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Unauthorized");
    }

    const existing = await userByExternalId(ctx, identity.subject);
    const requestedName = args.name.trim().slice(0, 80);
    const name =
      requestedName && !isPlaceholderName(requestedName)
        ? requestedName
        : existing && !isPlaceholderName(existing.name)
          ? existing.name
          : "Member";
    const imageUrl = cleanImageUrl(args.imageUrl) ?? existing?.imageUrl;
    const email = cleanEmail(args.email) ?? existing?.email;

    if (existing === null) {
      return await ctx.db.insert("users", {
        name,
        externalId: identity.subject,
        imageUrl,
        email,
      });
    }

    if (
      existing.name !== name ||
      existing.imageUrl !== imageUrl ||
      existing.email !== email
    ) {
      await ctx.db.patch(existing._id, { name, imageUrl, email });
    }

    return existing._id;
  },
});

export const upsertFromClerk = internalMutation({
  args: { data: v.any() as Validator<UserJSON> }, // no runtime validation, trust Clerk
  async handler(ctx, { data }) {
    const userAttributes = {
      name: displayNameFromClerk(data),
      externalId: data.id,
      imageUrl: imageFromClerk(data),
      email: primaryEmailFromClerk(data),
    };

    const user = await userByExternalId(ctx, data.id);
    if (user === null) {
      await ctx.db.insert("users", userAttributes);
    } else {
      await ctx.db.patch(user._id, userAttributes);
    }
  },
});

export const deleteFromClerk = internalMutation({
  args: { clerkUserId: v.string() },
  async handler(ctx, { clerkUserId }) {
    const user = await userByExternalId(ctx, clerkUserId);

    if (user !== null) {
      await ctx.db.delete(user._id);
    } else {
      console.warn(
        `Can't delete user, there is none for Clerk user ID: ${clerkUserId}`,
      );
    }
  },
});

export async function getCurrentUserOrThrow(ctx: QueryCtx) {
  const userRecord = await getCurrentUser(ctx);
  if (!userRecord) throw new Error("Can't get current user");
  return userRecord;
}

export async function getCurrentUser(ctx: QueryCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (identity === null) {
    return null;
  }
  return await userByExternalId(ctx, identity.subject);
}

async function userByExternalId(ctx: QueryCtx, externalId: string) {
  return await ctx.db
    .query("users")
    .withIndex("byExternalId", (q) => q.eq("externalId", externalId))
    .unique();
}
