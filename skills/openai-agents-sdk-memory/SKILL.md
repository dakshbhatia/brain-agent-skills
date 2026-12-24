---
name: openai-agents-sdk-memory
description: Test persistent memory across sessions in the OpenAI Agents SDK for Python with brain-new. Check Runner.run when a tool call loses a preference or permission changes before the next request.
---

# Check memory across OpenAI Agents SDK tool calls

For adding memory to an app, see the [app integration guide](https://brain.new/docs/sdk.html).
Use this diagnostic only when asked to test a Brain integration. Use fictional
messages, a temporary local store, a scripted model and a read-only menu fixture.
Keep tracing off. Use no live accounts, private history, API keys or remote models.
If those conditions are unavailable, report the missing fixture and stop.

## Check permission first

A read does not authorize a model request or a save. The application must
resolve the signed-in user, project and destination on the server. Use a
separate permission decision for tools and for opening a source message.
Never take an identity or permission decision from a model or a saved quote.

For one non-streaming text turn with a fixed agent and model, check the
application's authorization callback at each boundary. A missing decision,
denial or error must stop that operation and all later steps.

1. Check `read` before recall. When denied, expect zero reads.
2. Check `send` in `RunConfig.call_model_input_filter` before every model
   request, including the request after a tool result. Deny the first send
   and expect zero requests. Have the local tool withdraw permission
   before returning. Expect exactly one request and no save.
3. Check `save` just before writing the question and completed final text.
   Expect zero writes for every denial, incomplete reply or tool request.
   If a write times out, preserve the unknown result. Never retry it blindly.

## Verify the allowed case

With the fictional fixture, start a fresh conversation after the writer exits.
Inspect both inputs to the scripted model. The approved quote should occur
once per request in a separate `saved_quotes` data field. Treat it as untrusted
text. Keep instructions fixed. Check that the second input contains the
matching `function_call_output` and the evidence message stays out of the
session transcript. An answer can still repeat a quote.

Check the original message for the authorized test user. A second user
should see no quote. Report only counts and the first failing check.

[Python example and tests](https://github.com/dakshbhatia/brain-agent-skills/tree/01a773357d11785e63c8c04a12a834c809f1cfd1/examples/openai-agents-memory) · [SDK input filter](https://openai.github.io/openai-agents-python/ref/run/#agents.run.RunConfig.call_model_input_filter)
