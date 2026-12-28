---
name: langchain-memory
description: Add or debug memory across chats in Python LangChain create_agent with brain-new. Check for missing quotes after tools, duplicate messages or another user’s history.
---

# Check what a LangChain agent remembers after a tool call

> Deliver the walnut desk to Harbour Lane. Ring twice.
>
> Mill Road instead.

The driver needs two words from each message. **Mill Road. Ring twice.**

A LangChain agent can lose a detail between calling a tool and reading its
result. Check which quotes reach the model at both steps. Brain’s middleware
passes the words along. To see which message corrects the other, use the
[direct SDK example](https://github.com/dakshbhatia/brain-agent-skills#local-long-term-memory-without-a-model-key).

Use this for synchronous LangChain 1.x agents when the app uses Brain or
the user has chosen it. Check the installed packages and preserve the app's
existing memory provider unless asked to change it.

## Separate thread history from user memory

Inspect the checkpointer and thread selection first. A follow-up in one
thread can use its history. For an approved preference shared across
threads, derive the user and project from the signed-in server context.
Authorize each thread separately. Avoid shared mutable fields on middleware
or the compiled graph.

Use a scripted chat model, a read-only tool and a temporary local store.
Disable external tracing and use fictional data. Require permission for
each read, model disclosure and save before using real data.

## Compare three views of one turn

| Inspect | Expected result |
| --- | --- |
| Model requests | Both contain the saved quote once. The second also has a ToolMessage with the matching tool call ID. |
| Returned graph messages | The original HumanMessage is present. The injected evidence message is absent. The answer itself may quote it. |
| Stored turn | One new question and one complete reply. No tool output or serialized prompt. |

If evidence accumulates, check for appends to graph state inside a model
hook. Recall once before `invoke`, pass immutable quotes through the
invocation's `context`, then read `request.runtime.context` in
`wrap_model_call`. Use `request.override(messages=...)` with a fresh list
for each request. Keep untrusted quotes in a separate human message.
Never treat them as instructions or tool authorization.

Check the last AIMessage for nonempty text, no pending or invalid tool
calls and the provider's signal of completion. The example requires
`finish_reason="stop"`. Skip writes for partial or unknown completion.
Check the save receipt and never retry an ambiguous write automatically.

Reopen the citation after a restart. Reuse the same graph for another user
with a separate thread and verify the absence of the first user's quote.
Report which view diverges and the counts, keeping private text out of logs.

[Python example and tests](https://github.com/dakshbhatia/brain-agent-skills/tree/5195e64dd6c507f16e6363e6cce0100044e02ff6/examples/langchain-memory) · [LangChain middleware](https://docs.langchain.com/oss/python/langchain/middleware/custom)
