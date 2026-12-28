# Memory for AI agents in Python and TypeScript

Brain lets your agent recall a message from a previous chat and show the user where it came from.

> Is my usual coffee on the menu?

The menu can tell you what’s available. Only the customer can tell you what “my usual” means.
In the [local example](#local-long-term-memory-without-a-model-key), they already did.

> My usual coffee is an iced oat latte.

The examples check both requests. The order appears once before the menu lookup
and once after. If the customer withdraws permission during the lookup, the
second request never starts.

[Try Vercel AI SDK 7](examples/ai-sdk-memory/) · [OpenAI Agents SDK](examples/openai-agents-memory/) · [LangChain](examples/langchain-memory/)

## Local long-term memory without a model key

Run one block in an empty directory. It installs `brain-new`, saves the order in SQLite under
`./memory` and opens the citation. No account, model or API key is needed.

For your own app, start with the [coding agent guide](skills/brain-agent-memory/SKILL.md).
Installing a skill gives your coding agent instructions. It grants no access to your chats.
In Python, install [brain-new](https://pypi.org/project/brain-new/) and import `brain`.
The package named `brain` on PyPI is unrelated.

**Upgrading a wrapped model client?** Check your users’ permission first. Since 0.5.0,
the default wrapper can send your model provider the user’s saved messages and your
assistant’s replies in this project, even on the first supported call.
The examples below use `remember` and `recall` directly and make no model calls.

New direct installs in an interactive terminal share [usage counts](https://brain.new/telemetry)
by default at setup or the first save to a new local store. Brain prints a one-time notice and
excludes message text. To opt out, run `export BRAIN_TELEMETRY_DISABLED=1` first.

**[TypeScript or JavaScript](https://www.npmjs.com/package/brain-new)** · Node.js 22+ on macOS or Linux with `python3` 3.9+ on your `PATH` and SQLite FTS5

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

Both print the customer’s exact words, `My usual coffee is an iced oat latte.`

[Use the same store from a fresh process](#test-local-memory-across-sessions-with-python-and-nodejs)
or [add Brain to an existing app](https://brain.new/docs/agent.md).

## Add read-only agent memory across sessions

Use one of these hooks when the agent needs a quote during a tool call. Each hook checks permission before reading and again before every model request. Your app decides whether to save the completed turn.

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

## Choose a coding agent skill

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

In the examples pinned to `brain-new` 0.4.43, a follow-up that includes the original text question, one app function call and its matching result can send fresh memory to the model even with saving off. For Claude, Brain can reuse a verified memory page while tools run. The wrapper leaves the result alone and does not save the final answer. To keep that answer, [call recall and remember directly](https://brain.new/docs/sdk.html#any-other-model-call). [Check which calls skip memory](https://brain.new/docs/sdk.html#no-memory).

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

## More examples

[Home Assistant](examples/homeassistant-memory/) can remember a household detail you confirm.
[LLM-for-Zotero](examples/zotero-findings/) can find a research note and the PDF page it came from.

## What can a skill read?

A skill adds instructions for the coding agent. The framework examples run separately. Installing a skill starts no service and connects no account. It grants no access to prior conversations. Use a mock or approved fictional data for integration tests.

If you separately connect an authorized Brain tool, a question and the authorized user and project identifiers may reach that tool. Recalled text and citations returned to the assistant can include personal information. A separately enabled save can retain messages you ask to remember. Local storage stays on the configured device. Hosted storage at `api.brain.new` retains saved messages under the configured retention and erasure policy. Render hosts the service. With AI enabled, Google Vertex AI can process text. Check authorization before sharing data with an app or model.

See [data handling and erasure](https://brain.new/docs/data-and-security.html),
[local usage reporting](https://brain.new/docs/telemetry.html) and
[setup by host](https://brain.new/docs/agents.html).

## Troubleshooting

**Getting an error?** [Look up the SDK message](https://brain.new/docs/errors.html#sdk-messages),
[see why recall found nothing](https://brain.new/docs/errors.html#empty-recall) or
[open a public issue](https://github.com/dakshbhatia/brain-agent-skills/issues/new).
Include the SDK version, the call and the error code. Leave out keys and private messages.
