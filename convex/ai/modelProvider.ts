import { OpenAIProvider, setTracingDisabled } from "@openai/agents";

const DEFAULT_BASE_URL = "https://api.groq.com/openai/v1";
const DEFAULT_MODEL = "openai/gpt-oss-20b";

let tracingDisabled = false;

export function moderationModelName(): string {
  const configured = process.env.MODERATION_MODEL?.trim();
  return configured || DEFAULT_MODEL;
}

export function moderationBaseUrl(): string {
  const configured = process.env.MODERATION_BASE_URL?.trim();
  return configured || DEFAULT_BASE_URL;
}

/**
 * The standard OpenAI model provider, pointed at an OpenAI-compatible endpoint.
 * Swap the key, base URL, or model here without changing moderation logic.
 */
export function createModerationModelProvider(): OpenAIProvider {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "GROQ_API_KEY is not set in the Convex deployment environment",
    );
  }

  if (!tracingDisabled) {
    setTracingDisabled(true);
    tracingDisabled = true;
  }

  return new OpenAIProvider({
    apiKey,
    baseURL: moderationBaseUrl(),
    useResponses: false,
  });
}
