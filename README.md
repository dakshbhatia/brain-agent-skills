# Brain skills for Python and TypeScript agents

Brain gives AI agents memory across chats.
Watch a new chat find the right address and cite the message that changed it.

```sh
uv run https://brain.new/docs/langchain-memory.py
```

This standalone [Python demo](https://brain.new/docs/langchain-memory.py) runs locally with a scripted model and no API key. It does not install any skills. [Choose a coding agent skill](#choose-a-coding-agent-skill). Use `uv` with Python 3.12+ on macOS, Linux or WSL 2.

The demo edits the order. What if the customer sends a separate message?

> Deliver the walnut desk to Harbour Lane. Ring twice.
>
> Mill Road instead.

The driver needs two words from each message. **Mill Road. Ring twice.**

Link the change to the order with `replaces`. The examples below show how to mark the second message as a correction and open both originals.

[Try Vercel AI SDK 7](examples/ai-sdk-memory/) · [OpenAI Agents SDK](examples/openai-agents-memory/) · [LangChain](examples/langchain-memory/)

## Local long-term memory without a model key

Pick a language and run one block in an empty directory on macOS or Linux.
On Windows, run the app and the store inside WSL 2. You need no account, model or API key.
This example keeps the messages on your computer.

**[TypeScript or JavaScript](https://www.npmjs.com/package/brain-new)** · Node.js 22+ with `python3` 3.9+ on your `PATH` and SQLite FTS5

```bash
npm install brain-new &&
node --input-type=module <<'EOF'
import { Brain } from "brain-new";

const app = new Brain({ project: "delivery", localPath: "memory", private: true });
const user = "user_123";
const order = await app.remember([
  { role: "user", content: "Deliver the walnut desk to Harbour Lane. Ring twice." }
], { user });
if (order.status !== "saved") throw new Error(order.status);

const change = await app.remember([
  { role: "user", content: "Mill Road instead.", replaces: order.saved[0].version }
], { user });
if (change.status !== "saved") throw new Error(change.status);

const result = await app.recall(
  "Where should the walnut desk go? What should the driver do at the door?",
  { user, includeDeclarations: true }
);
for (const source of result.citations) console.log((await source.open()).original.text);
EOF
```

**Python 3.12+** with SQLite FTS5. Install [brain-new](https://pypi.org/project/brain-new/) and import `brain`.
The package named `brain` on PyPI is unrelated.

```bash
python3 -m venv .venv && . .venv/bin/activate &&
python -m pip install brain-new &&
python - <<'PY'
from brain import Brain

with Brain(project="delivery", local_path="memory", private=True) as app:
    order, = app.remember([{
        "role": "user", "content": "Deliver the walnut desk to Harbour Lane. Ring twice."
    }], user="user_123").saved
    change, = app.remember([{
        "role": "user", "content": "Mill Road instead.", "replaces": order.version
    }], user="user_123").saved

    result = app.recall(
        "Where should the walnut desk go? What should the driver do at the door?",
        user="user_123", include_declarations=True
    )
    for source in result.citations:
        print(source.open()["original"]["text"])
PY
```

Both programs save the order and the change in SQLite under `./memory`.
They open the two citations and print the customer’s exact words.

```text
Deliver the walnut desk to Harbour Lane. Ring twice.
Mill Road instead.
```

How does the agent know which address to use? Your app links the new message to
the first with `replaces`. With `includeDeclarations: true` in TypeScript or
`include_declarations=True` in Python, `result.text` marks the second message
`[corrects line 1]`. Without the link, a search for the desk can return Harbour Lane alone.

[Use the same store from a fresh process](#test-local-memory-across-sessions-with-python-and-nodejs)
or [add Brain to an existing app](https://brain.new/docs/agent.md).

The examples use private mode. On a new direct install in an interactive terminal,
setup or the first ordinary save to a new local store shares [usage counts](https://brain.new/telemetry)
by default after a one-time notice. Counts exclude message text.
To opt out, run `export BRAIN_TELEMETRY_DISABLED=1` before setup or saving.

## Add read-only agent memory across sessions

Use one of these hooks when the agent needs a quote during a tool call. Each hook checks permission before reading and again before every model request. Your app decides whether to save the completed turn.

| Framework | Integration | Use it when |
| --- | --- | --- |
| Vercel AI SDK 7 `ToolLoopAgent` | [TypeScript prepareStep](examples/ai-sdk-memory/prepare-memory.ts) · [Setup](examples/ai-sdk-memory/#use-preparestep-for-read-only-memory) | A tool result drops a quote or the next request includes it twice. |
| OpenAI Agents SDK `SQLiteSession` | [Python input filter](examples/openai-agents-memory/prepare_memory.py) · [Setup](examples/openai-agents-memory/#keep-recalled-quotes-out-of-session-history) | A returning user starts a new conversation and the prior quote should stay out of the session transcript. |
| LangChain 1.x `create_agent` | [Python middleware](https://github.com/dakshbhatia/langchain-brain-new#readme) · [PyPI](https://pypi.org/project/langchain-brain-new/) | A graph needs one user’s context across tool steps without changing its message history. |

## Test persistent memory after a tool call

The agent calls a tool to check the delivery. Does it still know where to take the desk and what to do at the door?

Inspect both requests to the scripted model. Each should include both messages. If the user withdraws permission while the tool runs, the second request should never start. The tests check the requests themselves because a scripted reply can get the address right by chance.

| Framework | Run the example | Inspect |
| --- | --- | --- |
| [Vercel AI SDK](examples/ai-sdk-memory/) | TypeScript · `ToolLoopAgent` | [Both model requests and the final save](examples/ai-sdk-memory/memory.test.ts) |
| [OpenAI Agents SDK](examples/openai-agents-memory/) | Python · `Runner.run` | [The route check and both original messages](examples/openai-agents-memory/test_memory.py) |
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

When you use the Brain model wrapper, a follow-up that includes the original text question, one app function call and its matching result can send fresh memory to the model even with saving off. For Claude, Brain can reuse a verified memory page while tools run. The wrapper leaves the result alone and does not save the final answer. To keep that answer, [call recall and remember directly](https://brain.new/docs/sdk.html#any-other-model-call). [Check which calls skip memory](https://brain.new/docs/sdk.html#no-memory).

## Check a correction after a restart

On macOS or Linux with Node.js 22+ and Python 3.9+ with SQLite FTS5, run the [local check](https://brain.new/docs/sdk.html?tab=node&mode=local#install) in a fresh directory.

```sh
npx brain-new@0.5.2 doctor --json
```

Inspect `ok`, `results.exactSource` and `results.isolated`. The check uses a temporary store and fictional messages. It tests the SDK. Check your own app separately.

## Add persistent memory to a Python or TypeScript app

[Review brain-agent-memory/SKILL.md](skills/brain-agent-memory/SKILL.md). Use it to integrate [brain-new](https://brain.new/docs/agent.md), reopen a citation after a restart and check that a second user sees nothing. [Run the Python-to-Node example](https://brain.new/docs/sdk.html#python-to-node).

```shell
npx skills@1.12.2 add dakshbhatia/brain-agent-skills --skill brain-agent-memory
```

### Wrap an existing model client

With the user’s permission, Brain can send their messages and your agent’s replies to your model provider.
Check that permission before upgrading. Since 0.5.0, the default wrapper can send
both sides of a saved conversation in this project on the first supported call.
For matching user messages alone, set `speaker="human"` in Python or `speaker: "human"`
in TypeScript and leave `profile` and `include_declarations` (`includeDeclarations` in TypeScript) off.

### Test local memory across sessions with Python and Node.js

[Review the example](examples/python-to-node.sh) and run it from a checkout of this repository on macOS or Linux with Python 3.12+ and Node.js 22+.

```sh
sh examples/python-to-node.sh
```

Python saves the desk order. Node opens it, links the new address and checks that another customer sees nothing. Python opens both messages. Node erases them. A separate project checks what happens when the customer edits the order in place.

The script installs `brain-new` from PyPI and npm in a temporary directory. You need no model or API key.

## Search past chats in Claude Code or Gemini CLI

[Set up Brain Local](https://pypi.org/project/brain-local-memory/) first. You choose the profile and model provider that can use your saved messages.

Send the two delivery messages in one chat. In a new chat in the same app, ask for both messages and open the citations.

The [MCP server manifest](.github/mcp/server.json) shows how to start the server for either app.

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
