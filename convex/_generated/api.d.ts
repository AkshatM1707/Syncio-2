/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";
import type * as ai_contentHash from "../ai/contentHash.js";
import type * as ai_messageText from "../ai/messageText.js";
import type * as ai_modelProvider from "../ai/modelProvider.js";
import type * as ai_moderationInstructions from "../ai/moderationInstructions.js";
import type * as ai_moderationSchema from "../ai/moderationSchema.js";
import type * as ai_moderationService from "../ai/moderationService.js";
import type * as ai_moderatorAgent from "../ai/moderatorAgent.js";
import type * as channels from "../channels.js";
import type * as conversations from "../conversations.js";
import type * as http from "../http.js";
import type * as members from "../members.js";
import type * as messages from "../messages.js";
import type * as moderation from "../moderation.js";
import type * as moderationContext from "../moderationContext.js";
import type * as moderationRecords from "../moderationRecords.js";
import type * as reactions from "../reactions.js";
import type * as upload from "../upload.js";
import type * as users from "../users.js";
import type * as workspaces from "../workspaces.js";

/**
 * A utility for referencing Convex functions in your app's API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
declare const fullApi: ApiFromModules<{
  "ai/contentHash": typeof ai_contentHash;
  "ai/messageText": typeof ai_messageText;
  "ai/modelProvider": typeof ai_modelProvider;
  "ai/moderationInstructions": typeof ai_moderationInstructions;
  "ai/moderationSchema": typeof ai_moderationSchema;
  "ai/moderationService": typeof ai_moderationService;
  "ai/moderatorAgent": typeof ai_moderatorAgent;
  channels: typeof channels;
  conversations: typeof conversations;
  http: typeof http;
  members: typeof members;
  messages: typeof messages;
  moderation: typeof moderation;
  moderationContext: typeof moderationContext;
  moderationRecords: typeof moderationRecords;
  reactions: typeof reactions;
  upload: typeof upload;
  users: typeof users;
  workspaces: typeof workspaces;
}>;
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;
