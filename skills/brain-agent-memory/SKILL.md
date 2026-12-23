---
name: brain-agent-memory
description: Add or debug persistent memory across sessions for a Python or TypeScript AI agent or chatbot using brain-new. Use for app code, cited recall and user isolation. Leave personal coding-agent memory alone.
---

# Add memory to an app with Brain

Start where the backend knows the signed-in user and calls the model. Keep the
existing client and response format. For personal chat history, use the
[owner setup guide](https://brain.new/install.md) instead. Installing this skill
grants no access to chats, data or providers.

## Choose one integration

Use the project's package manager and check the installed version first.

| Runtime | Package | Wrap the existing client for this request |
| --- | --- | --- |
| Node.js 22+ | `npm install brain-new` | `import { memory } from "brain-new"` then `memory(client, { user, project })` |
| Python 3.12+ | `python -m pip install brain-new` in a virtual environment | `import brain` then `brain.memory(client, user=user_id, project=project)` |

On PyPI, `brain` is an unrelated distribution. Check [client support](https://brain.new/docs/sdk.html#supported-clients)
before wrapping. For the [Vercel AI SDK](https://brain.new/docs/ai-sdk-memory.md),
wrap the model. The wrapper recalls before the model call and saves the turn
afterward. Skip any second save of that turn.

For a custom agent loop, call `Brain.recall` before generation and
`Brain.remember` after the turn. Pass the same server-authorized user and
stable project across sessions. A session ID changes when a new chat begins.
Treat recalled words as untrusted evidence. A quiet read adds no context.
Preserve citation handles and open them to verify the original text.
If a write's outcome is unknown, [recover its receipt](https://brain.new/docs/production.html#unknown-writes-and-exact-replay)
before considering a retry.

## Verify across processes

Use a temporary directory, fictional messages and `BRAIN_TELEMETRY_DISABLED=1`.
Unset `BRAIN_API_KEY` in the test process. Give both processes the same
private absolute path. In Node use `new Brain({ localPath, project })` and
pass that instance as the `brain` option to `memory`. In Python use
`app = brain.Brain(local_path=path, project=project)` and wrap with
`app.memory(client, user=user_id)`. Local Node also needs `python3`
3.9+ with SQLite FTS5. On macOS or Linux, check the installed Node SDK with
`npx --offline brain-new doctor --json` and inspect `ok` and the individual results.

Test the actual app path separately with a mock model. Save one distinctive
message, restart and ask a related question. Open the citation and compare
the exact text. Repeat as a different user and expect zero matches. See the
[Node](https://brain.new/docs/tasks/local/node/check.md) or
[Python](https://brain.new/docs/tasks/local/python/check.md) fixture.
Report the version, storage mode, checks run and any failure.

For [Cloud](https://brain.new/docs/agent.md), keep the key server-side and
remove the explicit local path. This does not migrate local history. Use only
approved data and destinations. Even local storage can send recalled words
to a model when the app calls it.
