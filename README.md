# Brain agent skills

Brain is memory for AI agents and apps: every line it recalls opens the exact words it came from.

## Add persistent memory to a Python or TypeScript app

[Review brain-agent-memory/SKILL.md](skills/brain-agent-memory/SKILL.md). Use it to integrate [brain-new](https://brain.new/docs/agent.md), reopen a citation after a restart and check that a second user sees nothing. [Run the Python-to-Node example](https://brain.new/docs/sdk.html#python-to-node).

```shell
npx skills@1.12.2 add dakshbhatia/brain-agent-skills --skill brain-agent-memory
```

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
