---
name: openai-agents-memory
description: Add or debug persistent memory across sessions in the OpenAI Agents SDK for Python with brain-new. Use when Runner.run loses a returning user's preference after a function call, or stores an incomplete answer.
---

# Trace a preference through Runner.run

Check the installed versions of `openai-agents` and `brain-new`. Use this
pattern for a single non-streaming text turn when the app uses Brain or
the user has chosen it. Keep an existing provider unless asked to change it.

## Choose the right scope

For a follow-up in the same conversation, inspect the SDK session and the
history it supplies first. For a preference that should survive a new
session, keep the authenticated user and project stable across sessions.
Resolve both on the server. Never use a model-supplied ID to select memory.

Use a temporary local store and a scripted model with tracing disabled.
Save a fictional order, exit the writer, then start a new conversation.
Check that the citation opens the original words for the authorized user.
Work with fictional inputs until the app has permission to read, send
quotes to the chosen model and retain the final turn.

## Inspect the runner

1. Recall once for the original question before `Runner.run`. Use an
   unwrapped model. Encode the question and approved quotes in distinct
   JSON fields in user input. Treat quotes as untrusted data. Keep agent
   instructions static and authorize tools independently.
2. Make the model request a read-only tool. Inspect the captured inputs
   on both calls. The second needs the quote and a `function_call_output`
   with the matching call ID. A plausible scripted answer proves neither.
3. Check `result.final_output` and the last item in the last raw response.
   For this text path require a nonempty string and a completed message.
   Skip saving on a tool request, interruption, truncation or error.
   Handoffs and resumable runs need a separate completion check.
4. Save only the original question and final answer in one write. Check
   the receipt. Preserve an uncertain outcome for reconciliation.
   Never automatically repeat a write after a timeout.

Inspect the exported roles and text. Repeat with another user and expect
no prior quote. Report the first failing step and read/write counts without
printing private messages.

[Python example and tests](https://github.com/dakshbhatia/brain-agent-skills/tree/68e522a20fda2d594ae1ae77abb841912ea41e2b/examples/openai-agents-memory) · [SDK sessions](https://openai.github.io/openai-agents-python/sessions/)
