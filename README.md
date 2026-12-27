# Agent memory across sessions in TypeScript and Python

Your customer asks for “the usual” in a new chat. Brain can find the order in a previous conversation and open the message the customer wrote.

[Try it with Vercel AI SDK 7](examples/ai-sdk-memory/). The local example checks the order before and after a tool call, including what happens when the customer changes it.

Install `brain-new` from [npm](https://www.npmjs.com/package/brain-new) or [PyPI](https://pypi.org/project/brain-new/).
In Python, import `brain`. The PyPI package named `brain` is unrelated.
For a coding agent, start with the [app memory skill](skills/brain-agent-memory/SKILL.md)
or the [framework examples](#add-read-only-agent-memory-across-sessions).

**Getting an error?** [Look up the SDK message](https://brain.new/docs/errors.html#sdk-messages),
[see why recall found nothing](https://brain.new/docs/errors.html#empty-recall) or
[open a public issue](https://github.com/dakshbhatia/brain-agent-skills/issues/new).
Include the SDK version, the call and the error code. Leave out keys and private messages.

## Local long-term memory without a model key

If a chatbot forgets a preference between sessions, save the user’s words and recall them
when the user returns. To check the provenance of a quote, open its citation and read the
source message. Keep a simple setting such as a language code in the app’s existing store.

Run one block in an empty directory. It saves a fictional order in a local SQLite store at `./memory`
and prints the original message. You need no API key, account, model or server.

New direct installs in an interactive terminal share [usage counts](https://brain.new/telemetry)
by default at setup or the first save to a new local store. Brain prints a one-time notice and
excludes message text. To opt out, run `export BRAIN_TELEMETRY_DISABLED=1` first.

**TypeScript or JavaScript** · Node.js 22+ on macOS or Linux with `python3` 3.9+ on your `PATH` and SQLite FTS5

```bash
npm install brain-new &&
node --input-type=module <<'EOF'
import { Brain } from "brain-new";

const app = new Brain({ project: "coffee", localPath: "memory" });
await app.remember([{ role: "user", content: "My usual coffee is an iced oat latte." }], { user: "user_123" });
const { citations } = await app.recall("What’s my usual coffee order?", { user: "user_123" });
console.log((await citations[0].open()).original.text);
EOF
```

**Python 3.12+** on macOS or Linux with SQLite FTS5

```bash
python3 -m venv .venv && . .venv/bin/activate &&
python -m pip install brain-new &&
python - <<'PY'
from brain import Brain

app = Brain(project="coffee", local_path="memory")
app.remember([{"role": "user", "content": "My usual coffee is an iced oat latte."}], user="user_123")
print(app.recall("What’s my usual coffee order?", user="user_123").citations[0].open()["original"]["text"])
PY
```

Both examples print `My usual coffee is an iced oat latte.`

To add memory to an app that already calls a model, give your coding agent
[the app guide](https://brain.new/docs/agent.md). To check that a saved message survives a restart,
[run the Python-to-Node example](#test-local-memory-across-sessions-with-python-and-nodejs).

## Add read-only agent memory across sessions

These hooks check permission before recall and each model request. Your app decides whether to save a completed turn.

| Framework | Integration | Use it when |
| --- | --- | --- |
| Vercel AI SDK 7 `ToolLoopAgent` | [TypeScript prepareStep](examples/ai-sdk-memory/prepare-memory.ts) · [Setup](examples/ai-sdk-memory/#use-preparestep-for-read-only-memory) | A tool result drops a quote or the next request includes it twice. |
| OpenAI Agents SDK `SQLiteSession` | [Python input filter](examples/openai-agents-memory/prepare_memory.py) · [Setup](examples/openai-agents-memory/#keep-recalled-quotes-out-of-session-history) | A returning user starts a new conversation and the prior quote should stay out of the session transcript. |
| LangChain 1.x `create_agent` | [Python middleware](https://github.com/dakshbhatia/langchain-brain-new#readme) · [PyPI](https://pypi.org/project/langchain-brain-new/) | A graph needs one user’s context across tool steps without changing its message history. |

## Test persistent memory after a tool call

Use a scripted model and a local menu tool. With permission, expect two model requests and one save. Withdraw model access while the tool runs and expect one request and no save. Check the actual model inputs. A scripted reply can mention a drink that the model never saw.

| Framework | Run the example | Inspect |
| --- | --- | --- |
| [Vercel AI SDK](examples/ai-sdk-memory/) | TypeScript · `ToolLoopAgent` | [Both model requests and the final save](examples/ai-sdk-memory/memory.test.ts) |
| [OpenAI Agents SDK](examples/openai-agents-memory/) | Python · `Runner.run` | [The function result and the original quote](examples/openai-agents-memory/test_memory.py) |
| [LangChain](examples/langchain-memory/) | Python · `create_agent` | [Per-user context and graph history](examples/langchain-memory/test_memory.py) |

Review the instructions and audit for the skill you need. In [skills 1.12.2](https://github.com/vercel-labs/skills/blob/248fea646fa7fdc2ebee05b7c083550047bc884b/src/commands/add/add.ts#L579-L609), a Critical rating on any selected skill can stop an unattended install of the entire catalog.

```sh
npx skills@1.12.2 add dakshbhatia/brain-agent-skills --list
```

[Vercel AI SDK skill](skills/ai-sdk-memory/SKILL.md)

```sh
npx skills@1.12.2 add dakshbhatia/brain-agent-skills --skill ai-sdk-memory
```

[OpenAI Agents SDK review checklist](skills/openai-agents-sdk-memory/SKILL.md) · Inspect an existing Python test with fictional data.

**Do not install this diagnostic.** The [audit of the renamed diagnostic](https://skills.sh/dakshbhatia/brain-agent-skills/openai-agents-sdk-memory/security/snyk) rated its tracing and history instructions Critical. The revised checklist only reviews assertions in a test file. It requires no execution or store access. See the [previous audit](https://skills.sh/dakshbhatia/brain-agent-skills/openai-agents-memory/security/snyk) and [local permission tests](examples/openai-agents-memory/#check-permission-before-each-request).

[LangChain skill](skills/langchain-memory/SKILL.md)

```sh
npx skills@1.12.2 add dakshbhatia/brain-agent-skills --skill langchain-memory
```

With `brain-new` 0.4.43, a follow-up that includes the original text question, one app function call and its matching result can send fresh memory to the model even with saving off. For Claude, Brain can reuse a verified memory page while tools run. The wrapper leaves the result alone and does not save the final answer. To keep that answer, [call recall and remember directly](https://brain.new/docs/sdk.html#any-other-model-call). [Check which calls skip memory](https://brain.new/docs/sdk.html#no-memory).

## Check a correction after a restart

On macOS or Linux with Node.js 22+ and Python 3.9+ with SQLite FTS5, run the [local check](https://brain.new/docs/sdk.html?tab=node&mode=local#install) in a fresh directory.

```sh
npx brain-new@0.4.43 doctor --json
```

Inspect `ok`, `results.exactSource` and `results.isolated`. The check uses a temporary store and fictional messages. It tests the SDK. Check your own app separately.

## Add persistent memory to a Python or TypeScript app

[Review brain-agent-memory/SKILL.md](skills/brain-agent-memory/SKILL.md). Use it to integrate [brain-new](https://brain.new/docs/agent.md), reopen a citation after a restart and check that a second user sees nothing. [Run the Python-to-Node example](https://brain.new/docs/sdk.html#python-to-node).

```shell
npx skills@1.12.2 add dakshbhatia/brain-agent-skills --skill brain-agent-memory
```

### Test local memory across sessions with Python and Node.js

[Review the example](examples/python-to-node.sh) and run it from a checkout of this repository on macOS or Linux with Python 3.12+ and Node.js 22+.

```sh
sh examples/python-to-node.sh
```

The script installs `brain-new` from PyPI and npm in a temporary directory. Python saves a fictional message. A fresh Node process opens its citation, corrects the message and checks that a second user sees nothing. Python reopens the correction. Node erases both versions. The test uses no API key or model.

## What can a skill read?

A skill adds instructions for the coding agent. The framework examples run separately. Installing a skill starts no service and connects no account. It grants no access to prior conversations. Use a mock or approved fictional data for integration tests.

If you separately connect an authorized Brain tool, a question and the authorized user and project identifiers may reach that tool. Recalled text and citations returned to the assistant can include personal information. A separately enabled save can retain messages you ask to remember. Local storage stays on the configured device. Hosted storage at `api.brain.new` retains saved messages under the configured retention and erasure policy. Render hosts the service. With AI enabled, Google Vertex AI can process text. Check authorization before sharing data with an app or model.

See [data handling and erasure](https://brain.new/docs/data-and-security.html), [local usage reporting](https://brain.new/docs/telemetry.html) and [setup by host](https://brain.new/docs/agents.html). For support, [open an issue](https://github.com/dakshbhatia/brain-agent-skills/issues) without keys or private messages.
