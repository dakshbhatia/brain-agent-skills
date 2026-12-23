# Persistent memory for a Vercel AI SDK agent

[Read the TypeScript example](memory.ts) or [inspect the requests in the test](memory.test.ts).
Use Node.js 22.18+ on macOS or Linux with Python 3.9+ and SQLite FTS5.
Run these commands from this directory.

```sh
npm ci --ignore-scripts
npm test
```

The test writes a fictional coffee order, exits the writer process and opens the
same local store from a new session. The AI SDK runs a menu tool. Its mock model
returns scripted answers, so the test checks the requests themselves. It uses no
provider key. The temporary store is removed after each test.

## What to check after a tool call

- Call `recall` once for the signed-in user. The model should receive the saved
  quote in the first request and again alongside the menu result. Treat the
  quote as untrusted data. Keep it out of system instructions.
- Use the unwrapped model here. With [a tool result as the last message](https://brain.new/docs/sdk.html#no-memory),
  the wrapper skips recall and saving on that step.
- Save the question and the complete answer together. Leave out the menu result.
  Check the receipt before reporting a save. If its status is `unknown`, follow
  [the recovery guide](https://brain.new/docs/production.html#unknown-writes-and-exact-replay).
- Open the citation and compare it with the original order. A different user
  should see no quotes. A truncated reply should leave the store unchanged.

For an app, take the user and project from the server. Only send recalled words
to an approved model and save turns the user has agreed to keep. Local storage
does not keep a remote model from receiving the prompt.
