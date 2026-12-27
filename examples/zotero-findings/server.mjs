// Research findings that outlive a chat, for LLM-for-Zotero's Claude Code and Codex modes. See README.md.
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { Brain } from 'brain-new';
import { z } from 'zod';

if (process.platform === 'win32') {
  console.error('zotero-findings needs macOS or Linux. The local store does not run on Windows.');
  process.exit(1);
}

// private: everything stays in ./findings beside this file. No account, no network, no usage counts.
const brain = new Brain({
  private: true, project: 'zotero', localPath: fileURLToPath(new URL('./findings', import.meta.url)),
});
const me = { user: 'me' };
const KINDS = ['finding', 'correction', 'open question'];

// The words are saved exactly as given. The id carries the source: kind:library:itemkey:page:random
async function entries() {
  const rows = await brain.export(me).catch(error => { // oldest first
    throw new Error(error.receipt?.hint ?? error.message.split(', or set BRAIN_API_KEY')[0]); // a key changes nothing here
  });
  const replaced = new Set(rows.map(row => row.replaces));
  const all = rows.map(row => {
    const [kind, library, itemKey, page] = row.id.split(':');
    return { ...row, kind: kind.replace('-', ' '), library, itemKey, page, current: !replaced.has(row.version) };
  });
  const byVersion = new Map(all.map(entry => [entry.version, entry]));
  for (const entry of all) entry.old = byVersion.get(entry.replaces); // the one it corrects or answers
  return all;
}
const chain = entry => (entry ? [entry, ...chain(entry.old)] : []); // an entry and all it replaced, newest first

const where = entry => `item ${entry.itemKey}, page ${entry.page || 'not given'}`;
// Further lines of saved words get a mark, so that words copied from a paper cannot pass for another entry.
const words = entry => entry.content.replace(/\r\n|[\n\v\f\r\x85\u2028\u2029]/g, '\n  > ');
const show = entry => [
  `id ${entry.id} (saved ${entry.at.slice(0, 10)})`,
  `${entry.kind}: ${words(entry)}`,
  `Zotero library ${entry.library}, ${where(entry)} | zotero://select/items/${entry.library}_${entry.itemKey}`,
  ...(entry.old ? [`replaces the ${entry.old.kind} (${where(entry.old)}): ${words(entry.old)}`] : []),
].join('\n');

// One call at a time: an agent can send several at once, and the first ones would race to make the store.
let last = Promise.resolve();
const inTurn = work => input => (last = last.catch(() => {}).then(() => work(input)));

const answer = text => ({ content: [{ type: 'text', text }] });
const refuse = result => {
  throw new Error(result.status === 'unknown'
    ? 'It is not known whether this went through. Search before you try again.'
    : `Refused by the store: ${result.hint ?? result.local_code ?? result.error}`);
};

// The MCP client receives the instructions when it connects.
const instructions = readFileSync(new URL('./INSTRUCTIONS.md', import.meta.url), 'utf8');
const server = new McpServer({ name: 'zotero-findings', version: '0.1.0' }, { instructions });

server.registerTool('save_finding', {
  description: 'Save one finding, correction or open question about a paper in Zotero, so that a later chat can '
    + 'find it. Only when the person asks you to save it. One claim per call, in words that make sense alone.',
  inputSchema: {
    kind: z.enum(KINDS),
    text: z.string().trim().min(1).describe('The claim itself, naming the paper.'),
    library: z.number().int().positive().describe('Zotero library ID: 1 for My Library, another number for a group library.'),
    item_key: z.string().regex(/^[2-9A-NP-Z]{8}$/).describe('Key of the paper, 8 letters and digits (itemKey), not the numeric itemId.'),
    page: z.string().regex(/^[A-Za-z0-9.-]{0,16}$/).optional().describe('PDF page that shows it, counted from 1, such as 7 or 12-14. Leave out if unknown.'),
    replaces: z.string().optional().describe('id of the saved entry this one corrects or answers.'),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
}, inTurn(async ({ kind, text, library, item_key, page = '', replaces }) => {
  if (Buffer.byteLength(text) > 4000) throw new Error('Too long. Save one claim at a time, in a few sentences.');
  const old = (await entries()).find(entry => entry.id === replaces && entry.current);
  if (replaces && !old) throw new Error('No current entry has that id. Search again and use the id you find.');
  const id = [kind.replace(' ', '-'), library, item_key, page, randomUUID().slice(0, 8)].join(':');
  const saved = await brain.remember([{ role: 'user', id, content: text, ...(old ? { replaces: old.version } : {}) }], me);
  if (saved.status !== 'saved') refuse(saved);
  return answer(`Saved.\n${show((await entries()).find(entry => entry.id === id))}`);
}));

server.registerTool('search_findings', {
  description: 'Find what the person saved in earlier chats. The search matches words, not meaning: use words the '
    + 'finding itself would contain, or search by item key. A result is a pointer to a page, not evidence: read that '
    + 'page of the paper before you repeat it.',
  inputSchema: {
    query: z.string().trim().min(1).describe('One or more item keys list everything saved about those papers. '
      + '"open question", "finding" or "correction" lists that kind, "all" lists everything. Other words search every paper.'),
  },
  annotations: { readOnlyHint: true, openWorldHint: false },
}, inTurn(async ({ query }) => {
  const current = (await entries()).filter(entry => entry.current).reverse(); // newest first
  const keys = query.toUpperCase().split(/[^A-Z0-9]+/), kind = query.toLowerCase().replace(/s$/, '');
  // By key, also an entry that answers or corrects one about that paper from another paper.
  let hits = current.filter(entry => chain(entry).some(one => keys.includes(one.itemKey)) || entry.kind === kind || kind === 'all');
  let more = hits.length > 50;
  if (!hits.length) {
    // Words that only a replaced entry has lead to the current one too. The budget leaves room for long entries.
    const found = await brain.recall(query, { ...me, budget: 8000 });
    // By text: the store returns the same words only once, and two papers can have the same finding.
    const texts = new Set(found.citations.map(line => line.text));
    hits = current.filter(entry => texts.has(entry.content));
    more = found.status === 'partial';
  }
  if (!hits.length) return answer('Nothing saved matches. Try other words or the item key of the paper.');
  return answer(hits.slice(0, 50).map(show).join('\n\n')
    + (more ? '\n\nMore entries match than are shown. Use more specific words or an item key.' : ''));
}));

server.registerTool('forget_finding', {
  description: 'Erase one saved entry and the earlier entries it replaced. This cannot be undone. Only when the '
    + 'person asks you to forget it.',
  inputSchema: { id: z.string().describe('id of the entry, from search_findings.') },
  annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: false },
}, inTurn(async ({ id }) => {
  const gone = chain((await entries()).find(entry => entry.id === id));
  if (!gone.length) throw new Error('No entry has that id. Search again and use the id you find.');
  // Oldest first: if this stops halfway, the correction is still the one that is found.
  for (const entry of gone.toReversed()) {
    const erased = await brain.forget({ ...me, event: entry.id });
    if (erased.status !== 'done') refuse(erased);
  }
  return answer(gone.length === 1 ? 'Erased one entry.' : `Erased ${gone.length} entries.`);
}));

await server.connect(new StdioServerTransport());
