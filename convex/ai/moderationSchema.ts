import { z } from "zod";

export const MODERATION_CATEGORIES = [
  "harassment",
  "hate_speech",
  "profanity",
  "threat",
  "spam",
  "none",
] as const;

export const MODERATION_SEVERITIES = ["low", "medium", "high"] as const;

export const moderationContextSchema = z.object({
  channelName: z.string().trim().min(1).max(80).optional(),
  authorName: z.string().trim().min(1).max(80).optional(),
  authorRole: z.enum(["admin", "member"]).optional(),
  recentMessages: z
    .array(
      z.object({
        authorName: z.string().trim().min(1).max(80),
        body: z.string().trim().min(1).max(500),
      }),
    )
    .max(6)
    .optional(),
});

export const moderationResultSchema = z
  .object({
    isViolation: z.boolean(),
    category: z.enum(MODERATION_CATEGORIES),
    severity: z.enum(MODERATION_SEVERITIES),
    confidence: z.number().min(0).max(1),
    explanation: z.string().trim().min(1).max(600),
    evidence: z.array(z.string().trim().min(1).max(400)).max(6),
    requiresHumanReview: z.boolean(),
  })
  .strict()
  .superRefine((value, ctx) => {
    const violationCategory = value.category !== "none";
    if (value.isViolation !== violationCategory) {
      ctx.addIssue({
        code: "custom",
        path: ["category"],
        message: "isViolation must be true only when category is not none",
      });
    }
  });

export const moderationOutputSchema = {
  type: "json_schema" as const,
  name: "moderation_result",
  strict: true,
  schema: {
    type: "object" as const,
    additionalProperties: false as const,
    required: [
      "isViolation",
      "category",
      "severity",
      "confidence",
      "explanation",
      "evidence",
      "requiresHumanReview",
    ],
    properties: {
      isViolation: { type: "boolean" },
      category: { type: "string", enum: [...MODERATION_CATEGORIES] },
      severity: { type: "string", enum: [...MODERATION_SEVERITIES] },
      confidence: { type: "number" },
      explanation: { type: "string" },
      evidence: { type: "array", items: { type: "string" } },
      requiresHumanReview: { type: "boolean" },
    },
  },
};

export type ModerationCategory = (typeof MODERATION_CATEGORIES)[number];
export type ModerationSeverity = (typeof MODERATION_SEVERITIES)[number];
export type ModerationContext = z.infer<typeof moderationContextSchema>;
export type ModerationResult = z.infer<typeof moderationResultSchema>;

export type ModerationOutcome =
  { ok: true; result: ModerationResult } | { ok: false; error: string };

const REVIEW_CATEGORIES = new Set<ModerationCategory>([
  "threat",
  "hate_speech",
]);

function applyReviewFloor(result: ModerationResult): ModerationResult {
  const requiresHumanReview =
    result.requiresHumanReview ||
    result.severity === "high" ||
    REVIEW_CATEGORIES.has(result.category) ||
    result.confidence < 0.6;

  return { ...result, requiresHumanReview };
}

export function parseModerationResult(value: unknown): ModerationOutcome {
  const parsed = moderationResultSchema.safeParse(value);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const path = issue?.path.join(".") || "result";
    const message = issue?.message ?? "invalid";
    return {
      ok: false,
      error: `Invalid moderation result: ${path} ${message}`,
    };
  }

  return { ok: true, result: applyReviewFloor(parsed.data) };
}
