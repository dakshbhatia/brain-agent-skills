# Find a saved Zotero note and its PDF page in a new chat

> Deliver the walnut desk to Harbour Lane. Ring twice.
>
> Mill Road instead.

The driver needs two words from each message. **Mill Road. Ring twice.**

You can check each part of that answer against the message it came from.
For a research finding, you’ll want to open the page.

Save a note while reading a paper. In a new chat, Brain can find it with its
Zotero library, item key and PDF page. You can also keep open questions,
correct a finding or erase it.

The local server shares findings between Claude Code and Codex in LLM-for-Zotero.
The built-in Agent and Antigravity modes don’t load servers from your settings.

Use macOS or Linux with Node.js 22+, `python3` 3.9+ and the plugin already working
with Claude Code or Codex. Windows is unsupported.

## Before you connect a library

This server uses one store for every client that starts it from this folder. A search can send
saved words to your chat provider. Use a separate folder for each person and try a fictional paper
first. Only share findings you have permission to send.

## Set it up

1. Put this folder where it can stay, for example `~/zotero-findings`. Open a terminal in it:

   ```sh
   npm install --ignore-scripts
   npm test
   ```

   The test uses a temporary folder. It should end with `pass 1` and `fail 0`.

2. In the same terminal, add the server to the mode you use.

   Claude Code:

   ```sh
   claude mcp add --scope user zotero-findings -- "$(command -v node)" "$PWD/server.mjs"
   ```

   In the plugin's Claude Code settings, leave **Config source** on `default`. With `zotero-only` the agent cannot use it.

   Codex:

   ```sh
   codex mcp add zotero-findings -- "$(command -v node)" "$PWD/server.mjs"
   ```

   The Zotero plugin does not show Codex’s confirmation for erasing an entry. If a request to forget
   a finding is declined, open Codex directly, check the item key and page, and confirm only the
   entry you mean to erase. Leave the approval setting in place.

3. Restart Zotero and start a new chat.

## Try it

With a paper open, say:

> Save this as a finding, with its page: the paper divides the error by the standard deviation.

Then, in a new chat:

> What did I save about this paper? Check the page before you answer.

The agent gets this back:

```text
id finding:1:ABCD2345:7:d9ae6dae (saved 2026-12-27)
finding: Paper A divides the error by the standard deviation.
Zotero library 1, item ABCD2345, page 7 | zotero://select/items/1_ABCD2345
```

The page is the PDF page counted from 1, because the agent needs that number to open it again. The paper may print
another one.

Say "that is wrong, correct it" or "forget that finding" to change it. A correction shows the words it replaces.
Forgetting an entry erases those older words too.

Check the tool name and the entry before you approve a request.

## Good to know

- **When it saves:** only when you say so, and it reads the page again before it repeats a finding. These rules are in
  [INSTRUCTIONS.md](INSTRUCTIONS.md). The server hands that file to the agent, so there is nothing more to install. They are
  instructions to a model, not a lock.
- **Where it is:** in the folder `findings` beside the server, as readable text in a small database. This server needs
  no account and sends nothing anywhere. What a search finds goes to the model you chat with, like the rest of the chat.
  On another computer, links into group libraries can be wrong: Zotero numbers those libraries anew on each one.
- **Finding:** it matches whole words, not meaning, and shows about 8 entries for words. Another form of a word can
  miss, such as a Korean word with its ending. The item key of a paper lists everything saved about it, up to 50.
- **Erasing:** it takes the words out of the folder `findings`. The chats in which you said them, which Claude Code,
  Codex and the plugin keep, and your backups still hold them.
- **Removing it:** `claude mcp remove --scope user zotero-findings` or `codex mcp remove zotero-findings`, then delete
  this folder. Your findings go with it.
- **Test scope.** The included test starts the MCP server in a temporary folder with fictional papers.
  It does not open Zotero or call a model.

Made by the people of [Brain](https://brain.new). It keeps the findings with our npm package `brain-new`, in its local mode.
