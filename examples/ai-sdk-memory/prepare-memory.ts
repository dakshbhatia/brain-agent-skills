import type { ModelMessage } from "ai";
import type { Brain } from "brain-new";

type Authorize = (user: string, action: "read" | "send") => boolean | Promise<boolean>;

type Step = {
  initialMessages: ModelMessage[];
  responseMessages: ModelMessage[];
  stepNumber: number;
  experimental_steeringMessages?: ModelMessage[];
};

/** A fresh, read-only AI SDK 7 hook for one plain text turn. Server use only. */
export async function prepareMemory(
  brain: Brain, user: string, question: string, authorize: Authorize,
) {
  if (!user.trim() || !question.trim()) throw new Error("Missing user or question");
  if (await authorize(user, "read") !== true) throw new Error("Memory read denied");
  // The formatted recall keeps the link between a correction and the line it changes.
  // Without that link, Harbour Lane and Mill Road look like two possible destinations.
  const { citations, text: savedQuotes, status } = await brain.recall(question, { user, includeDeclarations: true });
  if (status === "partial") throw new Error("Incomplete memory. Ask the customer to confirm.");
  const evidence: ModelMessage = { role: "user", content: JSON.stringify({ savedQuotes }) };
  let nextStep = 0;
  async function prepareStep(step: Step) {
    const [input] = step.initialMessages;
    if (step.stepNumber !== nextStep || step.experimental_steeringMessages?.length ||
        step.initialMessages.length !== 1 || input?.role !== "user" || input.content !== question) {
      throw new Error("Prepare fresh memory for this turn");
    }
    nextStep++;
    if (await authorize(user, "send") !== true) throw new Error("Memory disclosure denied");
    // AI SDK 7 carries overrides forward. Rebuild from the original question
    // and the real responses to avoid injecting the same evidence twice.
    const messages = [...step.initialMessages, ...step.responseMessages];
    return { messages: citations.length ? [evidence, ...messages] : messages };
  }
  return { prepareStep, citations };
}
