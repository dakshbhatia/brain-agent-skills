import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { type TestContext } from "node:test";
import { MockLanguageModelV4 } from "ai/test";
import { Brain } from "brain-new";
import { answer } from "./memory.ts";

delete process.env.BRAIN_API_KEY;
process.env.BRAIN_TELEMETRY_DISABLED = "1";
const fact = "My usual coffee is an iced oat latte.";
const question = "Is my usual coffee on the menu?";
const reply = "Yes, the iced oat latte is available.";

function store(t: TestContext) {
  const localPath = mkdtempSync(join(tmpdir(), "coffee-"));
  t.after(() => rmSync(localPath, { recursive: true, force: true }));
  return { localPath, project: "coffee" };
}

function modelWithMenu(truncated = false) {
  const usage = {
    inputTokens: { total: 10, noCache: 10, cacheRead: undefined, cacheWrite: undefined },
    outputTokens: { total: 4, text: 4, reasoning: undefined },
  };
  return new MockLanguageModelV4({
    doGenerate: [
      {
        content: [{ type: "tool-call", toolCallId: "menu1", toolName: "menu", input: "{}" }],
        finishReason: { unified: "tool-calls", raw: "tool_calls" }, usage, warnings: [],
      },
      {
        content: [{ type: "text", text: truncated ? "Yes, the" : reply }],
        finishReason: { unified: truncated ? "length" : "stop", raw: undefined }, usage, warnings: [],
      },
    ],
  });
}

test("a previous session's quote reaches both steps and the final answer is saved once", async t => {
  const config = store(t);
  // The writer exits before the new agent opens the same local store.
  execFileSync(process.execPath, ["--input-type=module", "-e", `
    import { Brain } from "brain-new";
    const brain = new Brain(JSON.parse(process.argv[1]));
    const receipt = await brain.remember([{ role: "user", content: process.argv[2] }], { user: "ada" });
    if (receipt.status !== "saved") throw new Error(receipt.status);
  `, JSON.stringify(config), fact]);

  const brain = new Brain(config);
  const read = t.mock.method(brain, "recall");
  const write = t.mock.method(brain, "remember");
  const model = modelWithMenu();
  const result = await answer(brain, model, "ada", question);
  assert.equal(read.mock.callCount(), 1);
  assert.equal(write.mock.callCount(), 1);
  assert.equal(model.doGenerateCalls.length, 2);
  for (const { prompt } of model.doGenerateCalls) {
    const part = prompt.find(m => m.role === "user")?.content[0];
    assert.ok(part?.type === "text");
    assert.deepEqual(JSON.parse(part.text), { question, savedQuotes: [fact] });
    assert.ok(!JSON.stringify(prompt.filter(m => m.role === "system")).includes(fact));
  }
  const last = model.doGenerateCalls[1].prompt.at(-1);
  assert.equal(last?.role, "tool");
  assert.match(JSON.stringify(last), /espresso/);
  assert.equal(result.answer, reply);
  assert.equal(result.receipt.status, "saved");
  assert.equal((await result.citations[0].open()).original.text, fact);
  const saved = await brain.export({ user: "ada" });
  assert.deepEqual(saved.filter(m => m.role === "user").map(m => m.content).sort(), [fact, question].sort());
  assert.deepEqual(saved.filter(m => m.role === "assistant").map(m => m.content), [reply]);
  assert.equal(saved.length, 3);
  assert.deepEqual(await brain.export({ user: "ben" }), []);
  assert.deepEqual((await brain.recall(question, { user: "ben" })).citations, []);
});

test("an empty store adds no quotes and a truncated reply saves nothing", async t => {
  const brain = new Brain(store(t));
  const model = modelWithMenu(true);
  await assert.rejects(answer(brain, model, "ben", question), /No complete answer/);
  assert.equal(model.doGenerateCalls.length, 2);
  const part = model.doGenerateCalls[1].prompt.find(m => m.role === "user")?.content[0];
  assert.ok(part?.type === "text");
  assert.deepEqual(JSON.parse(part.text), { question, savedQuotes: [] });
  assert.deepEqual(await brain.export({ user: "ben" }), []);
});

test("an unknown save outcome reaches the caller without a retry", async t => {
  const brain = new Brain(store(t));
  const write = t.mock.method(brain, "remember", async () => ({
    status: "unknown" as const, error: "write_outcome_unknown" as const, events: [],
  }));
  const result = await answer(brain, modelWithMenu(), "ada", question);
  assert.equal(result.receipt.status, "unknown");
  assert.equal(write.mock.callCount(), 1);
});
