# 0139: Notion, read by manni

- **Status:** Implemented
- **Serves:** Maya · M5 and Devin · D5, for a claim on a Notion page.
- **Extends:** [0138](0138-citations-for-pages-outside-git.md), which left
  Notion to a command of the operator's own.
- **Verdict:** `manni cite` reads a Notion page itself. It needs one key, the
  name of the variable that holds a token.

0138 reads Confluence and Word itself, and leaves every other system to a
command under `tools:`. For Notion that meant a script in every repository, to
page through blocks and flatten them. Each script would build its lines its own
way, and a pin only holds while the lines are built the same way.

## The interface

Before, with a script to write and keep:

```yaml
tools:
  notion:
    command: [node, scripts/notion.mjs, "{input}"]
```

After:

```yaml
tools:
  notion:
    # string, required. The environment variable holding the connection's token.
    tokenEnv: NOTION_TOKEN
```

A page is `notion:<id>`, or its address, wherever a Confluence page is taken. No
flag, rule or report field is new.

## Decisions

1. **Blocks, not Markdown.** Notion also gives a page as Markdown, in one request.
   Its escaping and layout are Notion's to change, and a change would break every
   pin. A block's `plain_text` is only its text. Reading blocks costs a request for
   each block with others inside it.
2. **No history.** The REST API gives no earlier version of a page. So a changed
   claim reads `changed`, as it does for a page a command prints. The time of the
   last edit is no substitute, since it can't be read back as text.
3. **Missing and unshared are one answer.** Notion gives a 404 for both, and its
   message says so. Ours names both, because sharing the page is the usual fix.
4. **One spelling of an id.** Notion writes an id with dashes in its API and
   without them in addresses. `notion:` takes the second. The command line
   accepts either, and a manifest that holds dashes is refused with the reason.
5. **`tokenEnv` is required.** Notion answers no anonymous request.
6. **A `command` still wins.** `tools.notion.command` reads Notion with the
   operator's script, as before. The two keys together are refused.
7. **Inner pages are left out.** A page or a database inside a page has an id of its
   own. AI meeting notes are left out as well, since a transcript is generated.

## Stress test

1. **Someone moves or renames the page.** The id holds.
2. **A synced block changes at its original.** Every page that shows it reads the new
   text, so each claim on it is reported.
3. **A mentioned page is renamed.** The mention's text changes, and so does the line.
4. **The token expires.** The run stops with exit 2, and no page is reported missing.
5. **A block fails to load halfway.** The run stops. Half a page would report every
   sentence in the other half as changed.
6. **The page is opened over a database.** The address names the database and holds
   the page in its query. The page is read.

## Known limits

- A page with hundreds of toggles or tables is slow, at Notion's three requests a
  second.
- A row's properties can't be cited. Only the page's title and body are read.
