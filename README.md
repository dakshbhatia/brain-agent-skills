# Brain agent skills

Brain is memory for AI agents and apps: every line it recalls opens the exact words it came from.

## Add read-only agent memory across sessions

Recall one user’s saved preference. Check permission again after a tool runs. Open the original message behind the quote. Each integration leaves saving to your app.

| Framework | Integration | Use it when |
| --- | --- | --- |
| Vercel AI SDK 7 | [TypeScript prepareStep](examples/ai-sdk-memory/prepare-memory.ts) · [Setup](examples/ai-sdk-memory/#use-preparestep-for-read-only-memory) | A tool result drops a quote or the next request includes it twice. |
| OpenAI Agents SDK | [Python input filter](examples/openai-agents-memory/prepare_memory.py) · [Setup](examples/openai-agents-memory/#keep-recalled-quotes-out-of-session-history) | A returning user starts a new conversation and the prior quote should stay out of the session transcript. |
| LangChain 1.x | [Python middleware](https://github.com/dakshbhatia/langchain-brain-new#readme) · [PyPI](https://pypi.org/project/langchain-brain-new/) | A graph needs one user’s context across tool steps without changing its message history. |

## Test persistent memory after a tool call

Each example starts with an order saved by a previous process. Use a scripted model to inspect what the agent sees before and after it checks the menu. No model key is needed.

| Framework | Run the example | Inspect |
| --- | --- | --- |
| [Vercel AI SDK](examples/ai-sdk-memory/) | TypeScript · `ToolLoopAgent` | [Both model requests and the final save](examples/ai-sdk-memory/memory.test.ts) |
| [OpenAI Agents SDK](examples/openai-agents-memory/) | Python · `Runner.run` | [The function result and the original quote](examples/openai-agents-memory/test_memory.py) |
| [LangChain](examples/langchain-memory/) | Python · `create_agent` | [Per-user context and graph history](examples/langchain-memory/test_memory.py) |

Review the instructions for your framework, then install the skill in your project.

[Vercel AI SDK skill](skills/ai-sdk-memory/SKILL.md)

```sh
npx skills@1.12.2 add dakshbhatia/brain-agent-skills --skill ai-sdk-memory
```

[OpenAI Agents SDK skill](skills/openai-agents-memory/SKILL.md)

[Check the audit](https://skills.sh/dakshbhatia/brain-agent-skills/openai-agents-memory/security/snyk) before installing. If the audit shows Critical, stop the install. [Review the local permission tests](examples/openai-agents-memory/#check-permission-before-each-request) to see what happens when access changes after a tool call.

```sh
npx skills@1.12.2 add dakshbhatia/brain-agent-skills --skill openai-agents-memory
```

[LangChain skill](skills/langchain-memory/SKILL.md)

```sh
npx skills@1.12.2 add dakshbhatia/brain-agent-skills --skill langchain-memory
```

For a model call that ends with a tool result, [recall once per question and save the final reply](https://brain.new/docs/sdk.html#any-other-model-call). [Check when the wrapper skips a call](https://brain.new/docs/sdk.html#no-memory).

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

The skills install instructions only. The framework examples run separately. Installing a skill starts no service and connects no account. It grants no access to prior conversations. Use a mock or approved fictional data for integration tests.

If you separately connect an authorized Brain tool, a question and the authorized user and project identifiers may reach that tool. Recalled text and citations returned to the assistant can include personal information. A separately enabled save can retain messages you ask to remember. Local storage stays on the configured device. Hosted storage at `api.brain.new` retains saved messages under the configured retention and erasure policy. Render hosts the service. With AI enabled, Google Vertex AI can process text. Check authorization before sharing data with an app or model.

See [data handling and erasure](https://brain.new/docs/data-and-security.html), [local usage reporting](https://brain.new/docs/telemetry.html) and [setup by host](https://brain.new/docs/agents.html). For support, [open an issue](https://github.com/dakshbhatia/brain-agent-skills/issues) without keys or private messages.
