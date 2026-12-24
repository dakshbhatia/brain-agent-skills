# Brain agent skills

Brain is memory for AI agents and apps: every line it recalls opens the exact words it came from.

To add memory to a Python or TypeScript app, start with [brain-agent-memory](skills/brain-agent-memory/SKILL.md). To test what happens after a tool call, choose your framework below.

## Local long-term memory without a model key

Keep a simple setting such as a language code in the app’s existing store. If a user asks where a preference came from, open the source message behind it. The examples below save a fictional order in a temporary SQLite store, start a new process and compare the recalled quote with the original message.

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

With `brain-new` 0.4.33, a follow-up that includes the original text question, one app function call and its matching result can send fresh memory to the model even with saving off. The wrapper leaves the result alone and does not save the final answer. To keep that answer, [call recall and remember directly](https://brain.new/docs/sdk.html#any-other-model-call). [Check which calls skip memory](https://brain.new/docs/sdk.html#no-memory).

## Check local agent memory before choosing an integration

On macOS or Linux with Node.js 22+ and Python 3.9+ with SQLite FTS5, run the [local check](https://brain.new/docs/sdk.html?tab=node&mode=local#install) in a fresh directory.

```sh
npx brain-new@0.4.33 doctor --json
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

## Data handling

The skills install instructions only. The framework examples run separately. Installing a skill starts no service and connects no account. It grants no access to prior conversations. Use a mock or approved fictional data for integration tests.

If you separately connect an authorized Brain tool, a question and the authorized user and project identifiers may reach that tool. Recalled text and citations returned to the assistant can include personal information. A separately enabled save can retain messages you ask to remember. Local storage stays on the configured device. Hosted storage at `api.brain.new` retains saved messages under the configured retention and erasure policy. Render hosts the service. With AI enabled, Google Vertex AI can process text. Check authorization before sharing data with an app or model.

See [data handling and erasure](https://brain.new/docs/data-and-security.html), [local usage reporting](https://brain.new/docs/telemetry.html) and [setup by host](https://brain.new/docs/agents.html). For support, [open an issue](https://github.com/dakshbhatia/brain-agent-skills/issues) without keys or private messages.
