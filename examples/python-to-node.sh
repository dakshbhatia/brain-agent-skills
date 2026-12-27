#!/bin/sh
# https://brain.new/docs/sdk.html#python-to-node
(
  set -eu
  workdir=$(mktemp -d)
  trap 'rm -rf -- "$workdir"' EXIT
  cd "$workdir"
  unset BRAIN_API_KEY PYTHONPATH
  export BRAIN_TELEMETRY_DISABLED=1
  python3 -m venv .venv
  . .venv/bin/activate
  python -m pip install -q --disable-pip-version-check brain-new==0.4.43
  npm install --prefix . --ignore-scripts --no-audit --no-fund brain-new@0.4.43 >/dev/null

  python - <<'PY'
from brain import Brain

brain = Brain(project="coffee", local_path="store")
message = "My usual coffee is an iced oat latte."
saved = brain.remember([{"id": "usual", "role": "user", "content": message}], user="user_123")
assert len(saved.saved) == 1
print("Python · remember", message)
PY

  node --input-type=module <<'JS'
import assert from "node:assert/strict";
import { Brain } from "brain-new";

const brain = new Brain({ project: "coffee", localPath: "store" });
const question = "What’s my usual coffee order?";
const user = { user: "user_123" };
const found = await brain.recall(question, user);
const source = found.citations[0];
const text = (await source.open()).original.text;
assert.equal(text, "My usual coffee is an iced oat latte.");
console.log("Node · citation.open()", text);

const corrected = "My usual coffee is a hot oat latte.";
const edit = await brain.remember([{ id: "usual", role: "user",
  replaces: source.version, content: corrected }], user);
assert.equal(edit.status, "saved");
const current = await brain.recall(question, user);
assert.deepEqual(current.citations.map(c => c.version), [edit.saved[0].version]);
assert.equal((await current.citations[0].open()).original.text, corrected);
assert.deepEqual((await brain.export(user)).map(m => m.content), [corrected]);
console.log("Node · corrected", corrected);

const other = await brain.recall(question, { user: "user_456" });
assert.equal(other.citations.length, 0);
assert.equal(other.text, "");
console.log("user_456 · citations", other.citations.length);
JS

  python - <<'PY'
from brain import Brain

brain = Brain(project="coffee", local_path="store")
result = brain.recall("What’s my usual coffee order?", user="user_123")
assert len(result.citations) == 1
text = result.citations[0].open()["original"]["text"]
assert text == "My usual coffee is a hot oat latte."
print("Python · reopened", text)
PY

  node --input-type=module <<'JS'
import assert from "node:assert/strict";
import { Brain } from "brain-new";

const brain = new Brain({ project: "coffee", localPath: "store" });
const user = { user: "user_123" };
const [source] = (await brain.recall("What’s my usual coffee order?", user)).citations;
const erased = await brain.forget(user);
assert.equal(erased.status, "done");
assert.equal(erased.receipt.removed.events, 1);
assert.equal(erased.receipt.removed.versions, 2);
await assert.rejects(source.open(), { message: "brain_local_approval_required" });
assert.deepEqual(await brain.export(user), []);
console.log("user_123 · forget", erased.status);
JS
)
