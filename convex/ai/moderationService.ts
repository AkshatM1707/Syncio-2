import {
  buildModerationPrompt,
  prepareModerationContent,
  prepareModerationContext,
} from "./messageText";
import {
  parseModerationResult,
  type ModerationContext,
  type ModerationOutcome,
} from "./moderationSchema";
import { runModeratorAgent } from "./moderatorAgent";

export type ModerationRequest = {
  content: string;
  context?: ModerationContext;
};

function normalizeModelOutput(value: unknown): unknown {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return value;
  }
}

function failure(error: unknown): ModerationOutcome {
  if (!(error instanceof Error) || !error.message.trim()) {
    return { ok: false, error: "Moderation failed" };
  }

  const message = error.message.replace(/\s+/g, " ").slice(0, 300);
  if (/api[_ -]?key|authorization|bearer /i.test(message)) {
    return { ok: false, error: "Moderation provider request failed" };
  }

  return { ok: false, error: message };
}

export async function moderateMessage(
  request: ModerationRequest,
): Promise<ModerationOutcome> {
  const prepared = prepareModerationContent(request.content);
  if (!prepared.ok) return prepared;

  const context = prepareModerationContext(request.context);
  const prompt = buildModerationPrompt(prepared.content, context);

  try {
    const runResult = await runModeratorAgent(prompt);
    if (runResult.finalOutput == null) {
      return {
        ok: false,
        error: "Moderator did not return a structured result",
      };
    }
    return parseModerationResult(normalizeModelOutput(runResult.finalOutput));
  } catch (error) {
    return failure(error);
  }
}
