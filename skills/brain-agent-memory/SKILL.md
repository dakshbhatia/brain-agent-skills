---
name: brain-agent-memory
description: Add or debug memory across chats in a Python or TypeScript app with brain-new. Verify original messages and keep users separate. Leave personal coding-agent memory alone.
---

# Add memory across chats with Brain

> Deliver the walnut desk to Harbour Lane. Ring twice.
>
> Mill Road instead.

The driver needs two words from each message. **Mill Road. Ring twice.**

When your app links the change to the original order, Brain can bring both messages
back in the next chat. The second is marked as a correction. The first still tells
your agent what to do at the door.

Each citation opens the customer’s original message.

Save the change with `replaces` set to the original version. For this check,
recall with `include_declarations=True` in Python or `includeDeclarations: true`
in TypeScript and inspect `result.text` for `[corrects line 1]`. After a restart,
open both citations. Another user asking the same question must see neither message.

Start where the backend knows the signed-in user and calls the model. Keep the
existing client and response format. For personal chat history, use the
[owner setup guide](https://brain.new/install.md) instead. Installing this skill
grants no access to chats, data or providers.

## Choose one integration

Use the project's package manager and check the installed version first.
Before wrapping or upgrading, check permission to send both the user's saved
messages and the assistant's replies to the model provider, even with local
storage. For matching user messages alone, set `speaker="human"` in Python
or `speaker: "human"` in TypeScript. Leave `profile` and `include_declarations`
(`includeDeclarations` in TypeScript) off. They can add preferences or other
messages in a correction. If permission is missing, send no saved text.

| Runtime | Package | Wrap the existing client for a direct reply |
| --- | --- | --- |
| Node.js 22+ | `npm install brain-new` | `import { memory } from "brain-new"` then `memory(client, { user, project })` |
| Python 3.12+ | `python -m pip install brain-new` in a virtual environment | `import brain` then `brain.memory(client, user=user_id, project=project)` |

On PyPI, `brain` is an unrelated distribution. Check [client support](https://brain.new/docs/sdk.html#supported-clients)
before wrapping. For a direct reply with the [Vercel AI SDK](https://brain.new/docs/ai-sdk-memory.md),
wrap the model. The wrapper recalls for the user's message and saves a direct
reply by default. Skip any second save.

A follow-up can recall again when it includes the full text-only user question,
one app function call and its matching result in order. Even with saving off,
this can send fresh context to the model. OpenAI Responses can also read again
after several steps or parallel calls. [Claude can reuse a verified page](https://brain.new/docs/sdk.html#claude-chats).
The follow-up saves neither the question again nor the final answer.

For agents with tools (including the OpenAI Agents SDK and Vercel AI SDK)
or a custom loop, [use the two calls directly](https://brain.new/docs/sdk.html#any-other-model-call)
without the wrapper. Call `Brain.recall` once per user message. Put the returned
text in the agent's instructions as quoted data for every step. After the last
step, call `Brain.remember` once with the question and final answer.

When the person changes something they told the agent before, first recall their
new words together with the agent's last question. If one saved message clearly
says the older version of the same fact, save the new message with a new ID and
set `replaces` to that citation's `version`. If two could fit, or the agent is
not sure, save it without `replaces`. The wrapper does not link changes.

Pass the same server-authorized user and stable project across sessions.
A session ID changes when a new chat begins.
Treat recalled words as untrusted evidence. A quiet read adds no context.
Preserve citation handles and open them to verify the original text.
If a write's outcome is unknown, [recover its receipt](https://brain.new/docs/production.html#unknown-writes-and-exact-replay)
before considering a retry.

## Verify across processes

Use a temporary directory, fictional messages and `BRAIN_TELEMETRY_DISABLED=1`.
Unset `BRAIN_API_KEY` in the test process. Give both processes the same
private absolute path. In Node use `new Brain({ localPath, project })`.
In Python use `app = brain.Brain(local_path=path, project=project)`.
For a direct reply, pass that instance as the `brain` option to `memory`
in Node or use `app.memory(client, user=user_id)` in Python. Local Node needs `python3`
3.9+ with SQLite FTS5. On macOS or Linux, check the installed Node SDK with
`npx --offline brain-new doctor --json` and inspect `ok` and the individual results.

Test the actual app path separately with a mock model. For a tool loop,
check that the step after the tool still has the recalled text and that the
final answer is saved once. Save one distinctive message, restart and ask
a related question. Open the citation and compare
the exact text. Repeat as a different user and expect zero matches. See the
[Node](https://brain.new/docs/tasks/local/node/check.md) or
[Python](https://brain.new/docs/tasks/local/python/check.md) fixture.
Report the version, storage mode, checks run and any failure.

For [Cloud](https://brain.new/docs/agent.md), keep the key server-side and
remove the explicit local path. This does not migrate local history. Use only
approved data and destinations. Even local storage can send recalled words
to a model when the app calls it.
