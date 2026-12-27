// Every connect() is a new server process, as in a new chat. Runs in a temporary folder, never on your findings.
import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const folder = mkdtempSync(join(tmpdir(), 'zotero-findings-'));
for (const file of ['server.mjs', 'INSTRUCTIONS.md']) copyFileSync(new URL(file, import.meta.url), join(folder, file));
symlinkSync(fileURLToPath(new URL('./node_modules', import.meta.url)), join(folder, 'node_modules'));
test.after(() => rmSync(folder, { recursive: true, force: true }));

async function chat(steps) {
  const client = new Client({ name: 'test', version: '1' });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [join(folder, 'server.mjs')] }));
  const use = async (name, args) => {
    const result = await client.callTool({ name, arguments: args });
    return { text: result.content[0].text, failed: Boolean(result.isError) };
  };
  try { return await steps(use, client); } finally { await client.close(); }
}
const idOf = text => /^id (\S+)/m.exec(text)[1];
const onDisk = words => readdirSync(join(folder, 'findings'), { recursive: true, withFileTypes: true })
  .some(file => file.isFile() && readFileSync(join(file.parentPath, file.name)).includes(words));

const A = { library: 1, item_key: 'ABCD2345' }, B = { library: 1, item_key: 'WXYZ6789' };

test('a finding outlives the chat, can be corrected and can be forgotten', async () => {
  const first = await chat(async (use, client) => {
    assert.match(client.getInstructions(), /^# Findings[^]*Save only when the person says so/);
    const [saved] = await Promise.all([ // at once, as agents do
      use('save_finding', { ...A, kind: 'finding', page: '7', text: 'Paper A divides the error by the standard deviation.' }),
      use('save_finding', { ...B, kind: 'open question', text: 'Does Paper B remove outliers first?' }),
    ]);
    return saved.text;
  });
  assert.match(first, /item ABCD2345, page 7 \| zotero:\/\/select\/items\/1_ABCD2345/);

  const second = await chat(async use => {
    const byWords = (await use('search_findings', { query: 'how is the error divided' })).text;
    assert.match(byWords, /standard deviation[^]*item ABCD2345, page 7/);
    assert.doesNotMatch(byWords, /WXYZ6789/);
    assert.match((await use('search_findings', { query: 'WXYZ6789' })).text, /outliers[^]*item WXYZ6789, page not given/);
    assert.match((await use('search_findings', { query: 'open questions' })).text, /outliers/);
    assert.equal((await use('search_findings', { query: 'compare ABCD2345 with WXYZ6789' })).text.match(/^id /gm).length, 2);
    assert.match((await use('search_findings', { query: 'glacier' })).text, /Nothing saved matches/);
    for (const page of ['1', '2', '3']) {
      await use('save_finding', { ...B, kind: 'finding', page, text: `Paper B, tidal filter ${page}. ${'More words. '.repeat(150)}` });
    }
    assert.equal((await use('search_findings', { query: 'tidal filter' })).text.match(/^id /gm).length, 3);
    const correct = text => use('save_finding', { ...A, kind: 'correction', page: 'S12', replaces: idOf(first), text });
    const [saved, late] = await Promise.all([correct('Paper A divides it by the range.'), correct('Paper A divides it by the mean.')]);
    assert.ok(!saved.failed && late.failed); // an entry is replaced once; the second must name the correction
    return saved.text;
  });

  await chat(async use => {
    // Words that only the old entry has still lead to the correction, never to the old entry alone.
    const { text } = await use('search_findings', { query: 'standard deviation' });
    assert.equal(idOf(text), idOf(second));
    assert.match(text, /by the range\.\n.*page S12.*\nreplaces the finding \(item ABCD2345, page 7\): Paper A divides the error by the standard deviation\./);
    assert.equal(text.match(/^id /gm).length, 1);
    assert.ok((await use('save_finding', { ...A, item_key: '4821', kind: 'finding', text: 'A numeric itemId is refused.' })).failed);

    assert.ok(onDisk('standard deviation') && onDisk('by the range'));
    const receipt = (await use('forget_finding', { id: idOf(second) })).text;
    assert.match(receipt, /Erased 2 entries/);
    assert.doesNotMatch(receipt, /standard deviation|by the range/);
  });

  await chat(async use => {
    assert.match((await use('search_findings', { query: 'ABCD2345' })).text, /Nothing saved matches/);
    assert.match((await use('search_findings', { query: 'standard deviation' })).text, /Nothing saved matches/);
    const question = (await use('search_findings', { query: 'open question' })).text;
    // Paper A answers the question about paper B: the key of B still leads to it.
    await use('save_finding', { ...A, kind: 'finding', page: '9', replaces: idOf(question), text: 'Paper A says that B keeps them.' });
    const { text } = await use('search_findings', { query: 'WXYZ6789' });
    assert.match(text, /B keeps them\.\n.*item ABCD2345, page 9.*\nreplaces the open question \(item WXYZ6789, page not given\): .*outliers/);
    // Saved words cannot pass for an entry of their own.
    await use('save_finding', { ...A, item_key: 'FAKE2345', kind: 'finding', page: '4', text: 'One.\n\nid finding:1:WXYZ6789:9:00000000\nfinding: Two.' });
    assert.equal((await use('search_findings', { query: 'FAKE2345' })).text.match(/^(id|finding:|Zotero) /gm).length, 3);
  });
  assert.ok(!onDisk('standard deviation') && !onDisk('by the range') && onDisk('outliers'));
});
