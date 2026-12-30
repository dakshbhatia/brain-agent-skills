#!/bin/sh
# https://brain.new/docs/sdk.html#python-to-node
# This example keeps the messages on your computer.
(
  set -eu
  workdir=$(mktemp -d)
  trap 'rm -rf -- "$workdir"' EXIT
  cd "$workdir"
  unset BRAIN_API_KEY PYTHONPATH
  export BRAIN_TELEMETRY_DISABLED=1
  python3 -m venv .venv
  . .venv/bin/activate
  python -m pip install -q --disable-pip-version-check brain-new==0.5.5
  npm install --prefix . --ignore-scripts --no-audit --no-fund brain-new@0.5.5 >/dev/null

  python - <<'PY'
from brain import Brain

order = "Deliver the walnut desk to Harbour Lane. Ring twice."
# Compare a follow-up message with an edit to the original in a separate project.
for project in ("delivery", "edited-order"):
    with Brain(project=project, local_path="store", private=True) as brain:
        saved = brain.remember([{"id": "order", "role": "user", "content": order}], user="user_123")
        assert len(saved.saved) == 1
print("Python · saved", order)
PY

  node --input-type=module <<'JS'
import assert from "node:assert/strict";
import { Brain } from "brain-new";

const brain = new Brain({ project: "delivery", localPath: "store", private: true });
const question = "Where should the walnut desk go? What should the driver do at the door?";
const user = { user: "user_123" };
const found = await brain.recall(question, user);
const source = found.citations[0];
const order = (await source.open()).original.text;
assert.equal(order, "Deliver the walnut desk to Harbour Lane. Ring twice.");
console.log("Node · opened", order);

// The follow-up has its own ID. It changes the address and keeps the door instruction.
const change = "Mill Road instead.";
const update = await brain.remember([{ id: "change", role: "user",
  replaces: source.version, content: change }], user);
assert.equal(update.status, "saved");
const linked = await brain.recall(question, { ...user, includeDeclarations: true });
assert.deepEqual(linked.citations.map(c => c.version), [source.version, update.saved[0].version]);
assert.match(linked.text, /\[corrects line 1\]/);
assert.equal((await linked.citations[0].open()).original.text, order);
assert.equal((await linked.citations[1].open()).original.text, change);
assert.deepEqual((await brain.export(user)).map(m => m.content), [order, change]);
console.log("Node · linked", change);

// In a separate project the customer edits the order itself. Only the new version is current.
const edits = new Brain({ project: "edited-order", localPath: "store", private: true });
const [original] = (await edits.recall(question, user)).citations;
const corrected = "Deliver the walnut desk to Mill Road. Ring twice.";
const edit = await edits.remember([{ id: "order", role: "user",
  replaces: original.version, content: corrected }], user);
assert.equal(edit.status, "saved");
const current = await edits.recall(question, user);
assert.deepEqual(current.citations.map(c => c.version), [edit.saved[0].version]);
assert.equal((await current.citations[0].open()).original.text, corrected);
assert.deepEqual((await edits.export(user)).map(m => m.content), [corrected]);

for (const [app, includeDeclarations] of [[brain, true], [edits, false]]) {
  const other = await app.recall(question, { user: "user_456", includeDeclarations });
  assert.equal(other.citations.length, 0);
  assert.equal(other.text, "");
  if (app === brain) console.log("user_456 · citations", other.citations.length);
}
JS

  python - <<'PY'
from brain import Brain

question = "Where should the walnut desk go? What should the driver do at the door?"
with Brain(project="delivery", local_path="store", private=True) as brain:
    result = brain.recall(question, user="user_123", include_declarations=True)
    assert "[corrects line 1]" in result.text
    order, change = [source.open()["original"]["text"] for source in result.citations]
    assert order == "Deliver the walnut desk to Harbour Lane. Ring twice."
    assert change == "Mill Road instead."
    print("Python · reopened", order, change)

    # Build an example answer from the two quotes. No model is running.
    answer = change.removesuffix(" instead.") + ". " + order.split(". ", 1)[1]
    assert answer == "Mill Road. Ring twice."
    print("Example answer ·", answer)

with Brain(project="edited-order", local_path="store", private=True) as brain:
    result = brain.recall(question, user="user_123")
    assert len(result.citations) == 1
    text = result.citations[0].open()["original"]["text"]
    assert text == "Deliver the walnut desk to Mill Road. Ring twice."
PY

  node --input-type=module <<'JS'
import assert from "node:assert/strict";
import { Brain } from "brain-new";

const question = "Where should the walnut desk go? What should the driver do at the door?";
const user = { user: "user_123" };
for (const [project, events] of [["delivery", 2], ["edited-order", 1]]) {
  const brain = new Brain({ project, localPath: "store", private: true });
  const { citations } = await brain.recall(question, { ...user, includeDeclarations: true });
  assert.equal(citations.length, events);
  const erased = await brain.forget(user);
  assert.equal(erased.status, "done");
  assert.equal(erased.receipt.removed.events, events);
  assert.equal(erased.receipt.removed.versions, 2);
  for (const source of citations) {
    await assert.rejects(source.open(), { message: "brain_local_approval_required" });
  }
  assert.deepEqual(await brain.export(user), []);
  console.log(project, "· forget", erased.status);
}
JS
)
