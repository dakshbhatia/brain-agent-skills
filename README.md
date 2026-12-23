# Brain agent skills

Brain is memory for AI agents and apps: every line it recalls opens the exact words it came from.

## Test persistent memory after a tool call

Each example starts with an order saved by a previous process. Use a scripted model to inspect what the agent sees before and after it checks the menu. No model key is needed.

| Framework | Run the example | Inspect |
| --- | --- | --- |
| [Vercel AI SDK](examples/ai-sdk-memory/) | TypeScript · `ToolLoopAgent` | [Both model requests and the final save](examples/ai-sdk-memory/memory.test.ts) |
| [OpenAI Agents SDK](examples/openai-agents-memory/) | Python · `Runner.run` | [The function result and the original quote](examples/openai-agents-memory/test_memory.py) |
| [LangChain](examples/langchain-memory/) | Python · `create_agent` | [Per-user context and graph history](examples/langchain-memory/test_memory.py) |

## Check local agent memory before choosing an integration

On macOS or Linux with Node.js 22+ and Python 3.9+ with SQLite FTS5, run the [local check](https://brain.new/docs/sdk.html?tab=node&mode=local#install) in a fresh directory.

```sh
npx brain-new@0.4.32 doctor --json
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

### Vercel AI SDK memory after a tool call

If your app already uses `brain-new` and `ToolLoopAgent`, [review the debugging skill](skills/ai-sdk-memory/SKILL.md). Use it when a preference disappears after a tool result or the same question is saved twice.

```sh
npx skills@1.12.2 add dakshbhatia/brain-agent-skills --skill ai-sdk-memory
```

[Run the TypeScript example](examples/ai-sdk-memory/) with a mock model and a local menu tool. Inspect both requests, open the saved quote and check which messages were saved.

For an agent that calls tools, [recall once per user message and save the final answer](https://brain.new/docs/sdk.html#any-other-model-call). The wrapper skips a call whose input ends with only a tool result.

## Read from an existing Brain tool

To have an agent add a cited read to your backend, use the Brain brief skill. For source integrations, see [Connectors](https://brain.new/connectors.html).

[Review brain-brief/SKILL.md](https://brain.new/examples/brain-brief/SKILL.md) before installing the integration instructions in a project. Installing this file grants no access and starts no background work.

```shell
npx skills@1.12.2 add dakshbhatia/brain-agent-skills --list
```

```shell
npx skills@1.12.2 add dakshbhatia/brain-agent-skills --skill brain-brief
```

## Data handling

This package contains instructions. It includes no MCP server, credentials, hooks or background process. It grants no access to prior conversations. Use a mock or approved fictional data for integration tests.

If you separately connect an authorized Brain tool, a question and the authorized user and project identifiers may reach that tool. Recalled text and citations returned to the assistant can include personal information. A separately enabled save can retain messages you ask to remember. Local storage stays on the configured device. Hosted storage at `api.brain.new` retains saved messages under the configured retention and erasure policy. Render hosts the service. With AI enabled, Google Vertex AI can process text. Check authorization before sharing data with an app or model.

See [data handling and erasure](https://brain.new/docs/data-and-security.html), [local usage reporting](https://brain.new/docs/telemetry.html) and [setup by host](https://brain.new/docs/agents.html). For support, [open an issue](https://github.com/dakshbhatia/brain-agent-skills/issues) without keys or private messages.
