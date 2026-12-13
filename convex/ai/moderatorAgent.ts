import { Agent, Runner } from "@openai/agents";

import { MODERATOR_INSTRUCTIONS } from "./moderationInstructions";
import { moderationOutputSchema } from "./moderationSchema";
import {
  createModerationModelProvider,
  moderationModelName,
} from "./modelProvider";

export function createModeratorAgent() {
  return new Agent({
    name: "ModeratorAgent",
    instructions: MODERATOR_INSTRUCTIONS,
    model: moderationModelName(),
    outputType: moderationOutputSchema,
    modelSettings: {
      temperature: 0.2,
    },
  });
}

export async function runModeratorAgent(prompt: string) {
  const agent = createModeratorAgent();
  const runner = new Runner({
    modelProvider: createModerationModelProvider(),
    tracingDisabled: true,
  });
  return runner.run(agent, prompt, { maxTurns: 2 });
}
