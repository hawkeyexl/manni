# 0138: Citations for pages outside git

- **Status:** Implemented
- **Serves:** Maya · M5, for a claim on a page outside the repository. Also
  Devin · D5, whose pull request job is where the warning belongs.
- **Depends on:** Three earlier proposals.
  - [0044](0044-citations-and-drift.md) defines a citation and its manifest.
  - [0045](0045-family-encryption-key.md) defines the family key and the keyed
    pin.
  - [0100](0100-citations-from-more-than-one-checkout.md) names a second place a source
    can be.
- **Extends:** 0044, from pages in a repository to pages anywhere.
- **Verdict:** `manni cite` reads a Word file, a Confluence page, or anything a
  command can print, and pins its claims like any other page's. manni never
  writes to those pages. A check that never touches the network still catches
  a changed source.

`manni cite` pins a sentence to the source lines it rests on, and fails when
either changes. It reads only the formats `manni meta` knows, on disk. Runbooks
in Confluence and handbooks in Word make the same claims from the same code,
and nothing warns anyone when that code changes.

Four rules shape this:

- **Claims matter more than sources.** Pages in Confluence and Word files come first. Citing those systems as sources comes last, and reuses the same readers.
- **No history is not a failure.** Everything that can work without old versions does. What can't is left out with one notice.
- **A private claim can have an encrypted hash, when someone asks for one.** manni never decides that for them. See decision 11.
- **The system or extension is the config key, written bare.** `tools.docx` and `tools.odt`, with no leading dot.

## The pain today

**Maya (M5)** pins claims on her Markdown pages, and a stale one turns the build red. Half her company's documentation isn't Markdown. The runbooks are in Confluence and the customer handbook is a Word file. Both state the same timeouts and limits, from the same code. When `lib/limits.ts` changes, nothing tells anyone that the runbook is now wrong. She finds out from an incident.

**Devin (D5)** already runs `manni cite check` on the pull request that changes the code. That job is exactly where the warning belongs. It has no way to know the runbook exists.

What happens today, on 4.35.1:

| They try | They get |
|---|---|
| `cite add handbook/spec.docx:1 …` | `Unsupported file type ".docx"`, exit 2 |
| A `confluence:12345:` key in a citations manifest | `cite check` **and** `meta validate` stop with `names "confluence:12345", which this run did not load`, exit 2 |
| Citing a `.docx` as a source | It works, and pins the zip's bytes (`"PK…"`) rather than its text |

## Worked example

Maya has a Confluence runbook, "Service limits", page 12345. It says requests time out after 30 seconds. The code says so in `lib/limits.ts:2`.

1. **She connects Confluence once**, in the code repository's `manni.config.yaml`:

   ```yaml
   tools:
     confluence:
       url: https://acme.atlassian.net/wiki
       tokenEnv: CONFLUENCE_TOKEN
   collections:
     - name: runbooks
       paths: ["confluence:**"]
       externalMetadata:
         - file: runbooks.citations.yaml
           keys: [citations]
   ```

2. **She looks at the page as manni reads it.** Confluence has no line numbers, so this is where she gets them. She pastes the URL from her browser.

   ```text
   $ manni cite show https://acme.atlassian.net/wiki/spaces/ENG/pages/12345/Service+limits
   confluence:12345  Service limits  version 14
        1  Timeouts
        2  Requests time out after 30 seconds.
        3  Retries
        4  A failed request is retried 3 times.
   ```

3. **She pins the sentence.**

   ```text
   $ manni cite add confluence:12345:2 lib/limits.ts:2 --id timeout
   confluence:12345: added timeout to runbooks.citations.yaml:3 (claim at line 2, sha256-898848…; source lib/limits.ts:2 "export const TIMEOUT = 30;", sha256-9e275f…, 3f9c2a1)
   ```

4. **Devin adds one flag to the pull request job.** `--offline` checks every source and fetches nothing, so the job needs no Confluence token.

   ```yaml
   - run: npx @hawkeyexl/manni cite check --offline -f github
   ```

5. **An engineer changes the timeout to 60.** Their pull request gets an annotation on the line they changed:

   ```text
   ::error file=lib/limits.ts,line=2,title=manni%3Acite/source-changed::timeout (lib/limits.ts:2): changed since 3f9c2a1, 1 commit. …%0AClaimed by confluence:12345
   ```

6. **Maya edits the runbook in Confluence, then re-pins.**

   ```text
   $ manni cite update confluence:12345 --accept --only timeout
   confluence:12345: timeout claim line 2 re-pinned (changed; sha256-898848… -> sha256-77b0de…)
   confluence:12345: timeout source lib/limits.ts:2 re-pinned at 81ab03c (changed; sha256-9e275f… -> sha256-51c4aa…)
   ```

7. **A nightly job, with the token, runs `manni cite check`.** It catches the other direction, where someone edits the runbook and the code didn't move.

The person who breaks the claim now hears about it in the pull request that breaks it.

## Decisions

### 1. A page elsewhere is `<system>:<id>`

`confluence:12345` is a page. `confluence:12345:2` is a line of it. The same spelling is used on the command line, in `collections[].paths`, as the manifest key and in every report.

A Confluence URL under `tools.confluence.url` is accepted wherever that spelling is, and reported in the short form.

A `.docx` file is just a file. It is spelled as a path, wherever it lives.

### 2. The system or extension is the config key

Settings go under the family's existing `tools:`. `confluence` is built in. Any other system or extension is a key with a `command`.

An extension is written without its dot: `tools.odt`, not `tools..odt`. A key doesn't have to say which kind it is, because the location does. `notion:1f0c9d2e` hands the `notion` command an id, and `notes.odt` hands the `odt` command a path. Extensions match in any case.

`.docx` is read without configuration. `tools.docx.command` replaces that reader. A format manni already reads as a page, such as `md` or `html`, can't be replaced, since its frontmatter holds entries.

One site per system. Two Confluence sites need a second name, which this proposal doesn't design.

### 3. manni reads those pages and never writes them

Entries always live in a sidecar manifest, through the `externalMetadata:` mechanism that already exists. A read-only token is enough. There are no markers, because a marker is a comment in the page.

### 4. A page is read as lines of text

The line is the unit of every pin, so each format gets one fixed rule:

| In the page | Becomes |
|---|---|
| Heading, paragraph, list item | One line |
| Table row | One line, with cells joined by ` \| ` |
| Code block | Its own lines, whitespace kept |
| Bold, links, colours, bullets, heading level | Dropped. Restyling is not drift. |
| Runs of spaces, non-breaking spaces | One space |
| Empty blocks | Skipped |
| Confluence panels and expands | Their contents, in order |
| Confluence comments, images, generated macros | Dropped |
| Word tracked changes | As if accepted |
| Word headers, footers, comments, footnotes | Dropped |

**This rule can't change casually.** Changing how a line is built breaks every pin made with the old rule. Golden fixtures hold it, and a change to one is a breaking change.

### 5. Only cited pages are fetched

A run fetches the pages the manifest names. `confluence:**` means "every Confluence page this manifest cites", not a crawl of the site.

### 6. History is something a system may offer

Today the question is "is git here?". It becomes "can this location show an older version?".

| | git | Confluence | `.docx` in git | `.docx` elsewhere, `command` |
|---|---|---|---|---|
| current, moved, changed, missing | yes | yes | yes | yes |
| `add`, `update`, `--accept`, `remove` | yes | yes | yes | yes |
| quotes, baselines, severity, every format | yes | yes | yes | yes |
| "changed since", `claim-reanchored`, `source-never-true`, `--show-diff` | yes | yes | yes | no |
| The guard on a blanket `--accept` | yes | yes | yes | no |
| Following a source to another file | yes | no | no | no |
| `cite history` | yes | no | yes | no |

Confluence's v2 API returns earlier versions with their bodies. A check reads versions only for an end that no longer holds, newest first, at most 25.

### 7. `--offline` skips an end instead of failing

An end that needs the network reads `skipped`, as every source does under `--no-check-sources`. The other end is still checked. That is what makes the pull request job work without a secret.

`manni check`, which runs inside agent hooks, always reads remote pages this way. It never makes a network request.

### 8. A problem reaching a system is not a finding about the page

Today's advice for `source-missing` is to remove the citation. Giving that advice during an outage would delete good pins.

- **Not found** is a finding, and the message says the token may be the reason.
- **Everything else** (no token, 401, 403, 429, 5xx, timeout) stops the run with exit 2.

### 9. Findings land where someone can act

GitHub can't annotate a Confluence page. A finding about the source is annotated on the source line. A finding about the claim is annotated on the manifest entry. An encrypted source is never named, so its finding goes on the manifest entry too. SARIF follows the same rule.

### 10. What doesn't change

- **The entry's shape.** A remote page's entry is an ordinary `manni:citations` entry. Baselines are derived, so no version is stored. The one schema change is the keyed claim pin in decision 11.
- **No new rule.** `claim-missing` and `source-missing` each gain a cause.
- **Other commands.** meta, lint, docevals and the rest never see a page only `cite` can read. Today their directory and glob expansion already skips a `.docx`, but its manifest entry would then stop `meta validate` with `which this run did not load`. They will ignore an entry that names a system or a file only `cite` reads. An entry for a page that is simply gone still fails, as now.
- **`meta` doesn't gain a `.docx` format.** This is a reader for `cite` only.

### 11. A claim on a private page can have an encrypted hash

A public repository can cite a private page. A plain `sha256-` hash of a short sentence lets anyone test a guess against it. A keyed `hmac-sha256-` hash doesn't, and an encrypted source already uses one.

**The person citing decides.** A claim's hash is plain unless they pass `--encrypt-claim`. manni doesn't guess from the page, the repository or whether a key is set.

| Flag on `add` | Effect |
|---|---|
| none | The claim is plain. The source is as today: encrypted when a key is available. |
| `--encrypt-claim` | The claim's hash is encrypted. With no key, it offers to create one, as `--encrypt` does. |
| `--encrypt` | The source is encrypted, as today. It doesn't touch the claim. |
| `--no-encrypt` | The source is plain, even when a key is available. |

The flags combine, and work on any page. `--no-encrypt` is new because encrypting a claim needs a key, and today a key encrypts every source. Without the flag, nobody could pair an encrypted claim with a plain source.

- **The hash's prefix records the choice**, so `check` needs no setting and `update` keeps each entry as it is. To switch one, remove it and add it again.
- **Checking an encrypted claim needs the key.** Without it the claim is a `claim-missing` warning that names the key, never a pass. `update` leaves it alone. The source is still checked.
- **A wrong key looks like a changed page**, because a keyed hash can't tell the two apart. When no version of the page holds the hash, the message says to check the key. `update --accept` then re-pins it only when `--only` names it, or one wrong key would re-pin every private claim.
- **`manni key rotate` re-keys these claims**, so it fetches those pages and needs their token. Its rule is unchanged: one claim that no longer holds is skipped, and nothing is written.
- **Three things stay readable.** They are the page's id, the line number and the entry's id. A plain hash that was already committed stays in git history.

This is `manni:citations:1.4.0` and its strict overlay. `cite` reads ordinary pages' entries under 1.2.0 today, so it moves to 1.4.0 with this. The default set keeps 1.2.0, as [0108](0108-a-claim-can-be-a-metadata-value.md) settled for 1.3.0. So a page `meta validate` reads needs 1.4.0 listed before its claims can have encrypted hashes. The only change is that `claim.integrity` also accepts `hmac-sha256-`, beside `lines` and not beside `pointer`. Every 1.3.0 entry stays valid.

## Configuration

Before:

```yaml
tools:
  vale:
    config: .vale.ini
collections:
  - name: site
    paths: ["docs/**/*.md"]
```

After:

```yaml
tools:
  vale:
    config: .vale.ini

  confluence:
    # string, required. The site's base URL, https only.
    url: https://acme.atlassian.net/wiki
    # string, optional. The environment variable holding the token.
    # "email:token" is sent as Basic auth, anything else as a bearer token.
    # A token with scopes works too, and is the one to use: read only.
    # Unset, requests are anonymous.
    tokenEnv: CONFLUENCE_TOKEN

  # Any other system: lowercase letters, digits and dashes, two characters or more.
  notion:
    # list of strings, required. Run without a shell. {input} is required once,
    # and becomes the page's id. Prints the page's text, one block per line.
    command: [node, scripts/notion.mjs, "{input}"]

  # Any extension, without its dot. {input} is the file's path.
  odt:
    command: [pandoc, --to, plain, --wrap=none, "{input}"]

collections:
  - name: site
    paths: ["docs/**/*.md"]
  - name: runbooks
    # confluence:** , or one page as confluence:12345. exclude: takes both too.
    paths: ["confluence:**"]
    externalMetadata:
      - file: runbooks.citations.yaml
        keys: [citations]
  - name: handbook
    paths: ["handbook/**/*.docx"]
    externalMetadata:
      - file: "{page}.citations.yaml"
        keys: [citations]
```

`docx` needs no entry, and takes a `command` to replace the built-in reader. `encryptionKey:` is unchanged. No other key changes, and nothing is needed for a repository that uses none of this.

A `command` is the operator's own configuration, so no `execution` grant gates it, as with a `command` eval defined in config.

## Command line

### New: `manni cite show <page>[:L[-L2]]`

Prints a page or a source as `cite` reads it, with the line numbers `add` takes.

| Argument or option | Default | Description |
|---|---|---|
| `<page>` | required | A file, `<system>:<id>`, a Confluence URL, or `-` for stdin |
| `--as <format>` | from the extension | Force the page format. Required with `-`. |
| `-f, --format <format>` | `pretty` | `pretty` or `json` |
| `-c, --config <path>`, `--no-config` | discovered | From PR 3, where the config names a system |

For a Markdown page the numbers are file lines, as everywhere else on the command line.

### Changed

| Command | Change |
|---|---|
| `check`, `update` | `[paths...]` accepts `<system>:<id>` and Confluence URLs. New `--offline`: "read nothing over the network; an end that needs it is skipped". |
| `add` | `<page>` accepts the same. With the last PR, `<src>` does too. New `--encrypt-claim`: "write the claim's hash encrypted; with no key, offer to create one". New `--no-encrypt`: "write source.file plain, even when an encryption key is available". |
| `remove` | `[paths...]` accepts the same. It reads only the manifest, so it never fetches. |
| `key rotate` | Re-keys encrypted claims, reading each page that has one. No new flag. |
| `history` | Walks git only. Leaves remote pages out and says so. |

## Ladder

```text
# 1. Minimal: a Word file, no config beyond its manifest
$ manni cite check handbook/spec.docx
✓ handbook/spec.docx
    ✓ timeout   :7 current   lib/limits.ts:2 current

1 file checked, 1 passed, 0 failed, 0 findings                          # exit 0

# 2. Config fallback: every collection, remote pages included
$ manni cite check
✓ handbook/spec.docx
✗ confluence:12345  Service limits
    ✗ timeout   :2 changed since version 14, 2 versions   lib/limits.ts:2 changed since 3f9c2a1, 1 commit
      …
      https://acme.atlassian.net/wiki/spaces/ENG/pages/12345

2 files checked, 1 passed, 1 failed, 2 findings (1 warning)             # exit 1

# 3. The pull request job: no token, no network
$ manni cite check --offline -q
✗ confluence:12345
    ✗ timeout   :2 skipped   lib/limits.ts:2 changed since 3f9c2a1, 1 commit   # exit 1

# 4. A system with no history
$ manni cite check notion:1f0c9d2e
manni: notion keeps no earlier versions manni can read, so its pages are checked without history: no reanchored claims, no diffs.
⚠ notion:1f0c9d2e
    ⚠ quota   :14 changed   lib/quota.ts:9 current                      # exit 0

# 5. Scripting
$ manni cite show confluence:12345 -f json | jq -r '.lines[1]'
Requests time out after 30 seconds.

# 6. An encrypted claim hash, beside a plain source
$ manni cite add confluence:12345:4 lib/retry.ts:8 --id retries --encrypt-claim --no-encrypt
confluence:12345: added retries to runbooks.citations.yaml:9 (claim at line 4, hmac-sha256-5e0c1a2b…; source lib/retry.ts:8 "export const RETRIES = 3;", sha256-c41d07…, 3f9c2a1)

# 7. Everything at once
$ manni cite check confluence:12345 handbook/ --collection runbooks --exclude '**/old/**' \
    --root ../api --repo sdk=../sdk --offline --baseline -f sarif -c manni.config.yaml

# 8. Usage errors, all exit 2: see the table below
```

## Messages

stderr unless noted. Every line starts `manni: `.

| When | Line | Exit |
|---|---|---|
| A system nobody configured | `No system named confluence is configured. Set tools.confluence in manni.config.yaml.` | 2 |
| The same, in a collection | `manni.config.yaml: collections[1].paths names confluence, which tools: does not configure.` | 2 |
| `url` missing | `manni.config.yaml: tools.confluence.url is required.` | 2 |
| `url` not https | `manni.config.yaml: tools.confluence.url must be an https URL.` | 2 |
| Unknown key without a `command` | `manni.config.yaml: tools has unknown key "confluense". Supported keys: vale, …, confluence. A reader of your own needs a command.` | 2 |
| An extension written with its dot | `manni.config.yaml: tools has unknown key ".odt". Write the extension without its dot: odt.` | 2 |
| `command` for a page format | `manni.config.yaml: tools.md cannot be set. manni reads md pages itself.` | 2 |
| `command` without `{input}` | `manni.config.yaml: tools.notion.command must hold {input} exactly once.` | 2 |
| `cite.repos` reuses a system's name | `manni.config.yaml: cite.repos.confluence is also a system under tools. Rename the repo.` | 2 |
| `tokenEnv` set, variable empty | `confluence: the environment variable CONFLUENCE_TOKEN named by "tokenEnv" is not set. Set it, or pass --offline to skip what needs it.` | 2 |
| 401 or 403 | `confluence: the site refused CONFLUENCE_TOKEN (HTTP 401).` | 2 |
| Still failing after one retry | `confluence:12345 could not be read: HTTP 503.` or `… timed out after 10000ms.` | 2 |
| Page over 5 MiB | `confluence:12345 is too large: the response exceeds the 5242880-byte limit.` | 2 |
| Reader command fails | `notion:1f0c9d2e: node scripts/notion.mjs exited 1: <last output>` | 2 |
| Reader prints nothing | `notion:1f0c9d2e: node scripts/notion.mjs printed no text.` | 2 |
| A Word file on stdin | `A Word document cannot be read from stdin. Pass its path.` | 2 |
| Not a readable Word file | `handbook/spec.docx is not a Word document manni can read.` | 2 |
| `add` with no manifest | `confluence:12345 has nowhere to keep citations. Add a collection whose paths cover it and whose externalMetadata owns citations.` | 2 |
| A remote collection uses `{page}` | `manni.config.yaml: collections[1].externalMetadata[0].file uses {page}, and confluence pages have no path. Name one file.` | 2 |
| `--marker` | `--marker writes into the page, and manni only reads confluence:12345. Drop --marker.` | 2 |
| `show` range past the end | `confluence:12345 has 4 lines; line 9 is out of range.` | 2 |
| `history` meets remote pages | `cite history walks git, so 2 pages are left out: confluence:12345, confluence:12399.` | unchanged |
| Page not found, on stdout | `claim-missing`: `timeout: confluence:12345 is not there, or CONFLUENCE_TOKEN cannot see it. Check the page and the token before removing the entry.` | warning |
| Encrypted claim, no key, on stdout | `claim-missing`: `timeout: no encryption key is available to check this claim. Set MANNI_ENCRYPTION_KEY, or encryptionKey: at the top of manni.config.yaml.` | warning |
| Encrypted claim that no version holds, on stdout | `claim-changed`, ending `If the key was rotated, update MANNI_ENCRYPTION_KEY.` | as `claim-changed` |
| `key rotate`, token variable empty | `confluence: the environment variable CONFLUENCE_TOKEN named by "tokenEnv" is not set. Rotation reads every page with an encrypted claim. Nothing was written.` | 2 |
| `key rotate`, claim no longer holds | `changed; run `manni cite update --accept` before rotating` | 1 |
| Source page not found, on stdout | `source-missing`: `missing (confluence:12345 is not there, or CONFLUENCE_TOKEN cannot see it)` | 1 |

A token never appears in a message.

## Output shapes

`cite check -f json`. The new members appear only for a page a system serves.

```json
{
  "file": "confluence:12345",
  "title": "Service limits",
  "url": "https://acme.atlassian.net/wiki/spaces/ENG/pages/12345",
  "version": "16",
  "citations": [{
    "id": "timeout",
    "claim": { "status": "changed", "baselineVersion": "14", "historyAvailable": true },
    "source": { "src": "lib/limits.ts:2", "status": "changed" }
  }]
}
```

`cite show -f json`:

```json
{ "page": "confluence:12345", "title": "Service limits", "url": "https://…", "version": "14",
  "firstLine": 1, "lines": ["Timeouts", "Requests time out after 30 seconds."] }
```

`title`, `url` and `version` are left out where the reader has none.

An entry with an encrypted claim and a plain source:

```yaml
- id: retries
  claim: { lines: 4, integrity: hmac-sha256-5e0c1a2b… }
  source: { file: lib/retry.ts, lines: 8, integrity: sha256-c41d07… }
```

`manni key rotate -f json` rows gain `"end": "claim"` for a re-keyed claim. Existing rows are unchanged.

As a source, in the last PR, no field is new. The system sits in `repo`:

```yaml
source: { repo: confluence, file: "12345", lines: 2, integrity: sha256-… }
```

## API

| Export | Change |
|---|---|
| `runShow` and its result type | Added |
| `CheckOptions.offline`, `UpdateOptions.offline` | Added, optional |
| `PageCitationReport.title`, `.url`, `.version` | Added, optional |
| `baselineVersion` on both ends | Added, optional |
| `AddOptions.encrypt` | `false` now means a plain source. Absent is still "follow the key". |
| `AddOptions.encryptClaim` | Added, optional |
| `ReencryptedCitation.end` | Added, optional |

## Build order

Five PRs, each useful alone.

1. **`feat(cite): claims in Word files, and cite show`.** The `.docx` reader, `cite show`, and page locations separated from page formats. No network.
2. **`feat(cite): encrypted hashes for claims`.** `manni:citations:1.4.0`, `--encrypt-claim`, `--no-encrypt`, rotation. It lands before Confluence, so the choice exists from the first private page anyone cites.
3. **`feat(cite): claims in Confluence pages`.** `tools.confluence`, `<system>:<id>`, remote collections, `--offline`, version history, where findings land. The largest one.
4. **`feat(cite): readers for any other system or format`.** `command` under `tools:`.
5. **`feat(cite): cite those systems as sources`.** `repo: confluence` on the source end.

Built-in Notion, Google Docs and Jira follow on request. PR 4 covers them meanwhile.

Three pieces are reused rather than written. The HTTP code behind remote manifests moves to `src/shared/`. The Confluence and Word XML go through the parser already installed. Node's own `zlib` opens the `.docx`. **No new dependency.**

## Where it goes in the code

| Piece | Files |
|---|---|
| **PR 1** `.docx` reader | New `src/cite/readers/docx.ts`. It uses `inflateRawSync` with `maxOutputLength`, and `@xmldom/xmldom` as `src/meta/extractors/xml-read.ts` does. `src/graph/core/zip.ts` only writes archives, so the reading half is new. |
| One read function for every end | Today there are four separate UTF-8 reads: `readTarget` in `commands/check.ts`, `readPageFile` in `commands/add.ts`, `readTracked` in `core/sources.ts`, and `showFile` in `core/git.ts`. The last must return bytes, so an old `.docx` can be read from a commit. |
| A page with no metadata | `readPage` and `pickExtractor` in `core/page.ts`: no frontmatter, body from line 1 |
| `cite show` | New `src/cite/commands/show.ts`, mounted in `src/cite/cli.ts` |
| Entries other commands ignore | `orphanEntries` and the stray `{page}` check in `src/meta/core/external-metadata.ts` |
| **PR 2** encrypted claims | `schemas/citations/1.4.0.json` and its strict overlay. `core/claims.ts`, `core/reanchor.ts` and `commands/update.ts` pass the key to `hashLines`, which already takes one. `core/reencrypt.ts` and `key/commands/rotate.ts` for rotation. |
| **PR 3** Confluence | `src/shared/tools.ts`, `src/shared/collections.ts`, new `src/cite/readers/confluence.ts`, and the reporters. The HTTP code moves from `src/meta/core/external-metadata-fetch.ts` to `src/shared/`. |
| **PR 4** `command` readers | `src/shared/tools.ts`, new `src/cite/readers/command.ts`, on `src/shared/exec.ts` |
| **PR 5** systems as sources | `checkoutResolver` in `commands/check.ts` and the existing `SourceIndex.read` hook |

Each PR is built test first, with fixtures under `test/fixtures/cite/`.

## Stress test

1. **A page id looks like a line number.** `confluence:12345` reads today as line 12345 of a file named `confluence`. Once a system is configured, its name wins. Only a root file with exactly that name is affected.
2. **Someone reorders the page.** The hash finds the sentence at its new line and `update` repairs it, as in Markdown.
3. **Someone rewords and moves a sentence at once.** `claim-changed`, with no new location. A marker would have followed it, and there are none here.
4. **A reviewer comments on the sentence.** Confluence wraps the words in a comment tag. The tag is dropped, so the pin holds.
5. **The page moves to another space, or is renamed.** The id doesn't change, so nothing does.
6. **A pull request from a fork.** It has no secrets. `--offline` needs none.
7. **A pull request adds an entry for a private page.** A job holding the token would fetch it. The report shows a status, the title and the URL, never the text, unless `--show-diff` is on. The fix is a token scoped to the spaces you cite.
8. **A private sentence's hash is in a public repository.** Anyone can test guesses against a plain one. `--encrypt-claim` stops that. The reference page says so, and leaves the choice to the reader.
9. **A redirect to another host.** The token isn't sent, as with remote manifests.
10. **A `.docx` built to exhaust memory.** Unpacked size is capped, and only the document part is read.
11. **An existing pin on a whole `.docx` source.** It hashed the zip, and no version's text ever had that hash. So it reads `source-never-true` once, and `update --accept --only <id>` re-pins it.
12. **A Windows path such as `C:\docs`.** System names have two or more characters.
13. **A Confluence token with scopes.** Atlassian accepts those on `api.atlassian.com/ex/confluence/<cloudId>`, not on the site's own URL. When an `atlassian.net` site answers 401 or 403, manni looks up the site's cloud id and tries there once. That is the only other host the token is ever sent to, and `url` stays the address people know.
14. **A fork's pull request, with encrypted claims.** No key and no token. `--offline` skips the claim. The source is still checked if it is plain, and an encrypted one needs the key, as today.

## Known limits

- Confluence Cloud only. Data Center has a different API, and `command` covers it.
- One site per system.
- Text in images and in macros that generate content can't be cited.
- A Confluence edit after the last nightly run isn't caught until the next one.

## Verification

- Unit tests for each reader against golden text, and for each message above.
- A local HTTP server stands in for Confluence: versions, 401, 404, 429 then success, 503, a cross-host redirect, an oversized body. No test touches the network.
- Integration tests on the built bin for each rung of the ladder.
- `docs:check-cli`, `docs:check-api`, `meta validate`, `cite check` and Vale all pass.
- **Dogfood.** On this repository, a `.docx` export of the Cite overview with three claims pinned to `src/cite/`, then one real Confluence page. Change a cited line and confirm that the `--offline` run fails with an annotation on it. Paste the output into the PR.

## Settled in review

1. **Test site.** PR 3 starts by confirming three things on a real Confluence Cloud site. They are that a token with scopes works through the gateway, how the cloud id is looked up, and which scope the versions endpoint needs.
2. **Public repositories do cite private pages.** So encrypted claim hashes are in, as PR 2. The person citing asks for one, and manni applies no default of its own.
3. **Existing `.docx` source pins may break once in a minor release.** The release note names `manni cite update --accept --only <id>`.
4. **Extensions are bare keys**: `tools.docx`, `tools.odt`.

## Acceptance checklist

**PR 1**
- [ ] `manni cite show docs/x.md` prints numbered file lines and exits 0. `-f json` prints the shape above.
- [ ] `cite add`, `check`, `update` and `remove` work on a `.docx` inside git, and in a folder with no git, where history is left out with one notice.
- [ ] `cite add handbook/spec.docx:7 …` writes the manifest, and the `.docx` is byte for byte unchanged.
- [ ] A `.docx` source pins its text. Restyling a paragraph leaves the pin `current`.
- [ ] `--marker` on a `.docx` exits 2 with its message.
- [ ] In a repository with a `.docx` collection beside its Markdown, `meta validate`, `lint check`, `docevals` and `manni check` give the same result as without it. A manifest entry for a deleted page still fails.
- [ ] A `.docx` from an earlier commit is read as text, so a changed claim names the commit it last held at.
- [ ] `test/fixtures/cite/docx/` holds a file and golden text for each row of the text table that applies to Word.

**PR 2**
- [ ] `manni:citations:1.4.0` and its strict overlay accept a keyed `claim.integrity` beside `lines`, refuse it beside `pointer`, and accept every 1.3.0 fixture.
- [ ] Each row of the table in decision 11 has a test, and so does `--encrypt-claim --no-encrypt`. With none of the new flags, `add` writes what it writes today, key or no key.
- [ ] With no key and no flag, nothing asks for a key and every command works.
- [ ] An encrypted claim with no key is a warning that names the key, and `update --accept` leaves it unchanged.
- [ ] `key rotate` re-keys an encrypted claim, and `check` passes under the new key. A drifted one is skipped, exits 1 and writes nothing.

**PR 3**
- [ ] `tools.confluence.url` and `.tokenEnv` are read, and each bad shape exits 2 with its message.
- [ ] `cite show`, `add`, `check`, `update` and `remove` work on `confluence:<id>`, and on its URL.
- [ ] `cite check` with no paths checks the pages the manifest names and fetches no others.
- [ ] A changed claim names the version it last held at.
- [ ] `cite check --offline` makes no request, needs no token, and exits 1 on a changed source.
- [ ] A 404 is a `claim-missing` warning. 401, 503 and a timeout exit 2 and report no finding.
- [ ] `-f github` annotates `lib/limits.ts` for a source finding and the manifest for a claim finding. An encrypted source's path appears in neither.
- [ ] `meta validate`, `lint check`, `docevals` and `manni check` pass in a repository with a `confluence:**` collection. `manni check` makes no request.
- [ ] No message, report or log contains the token.
- [ ] `--encrypt-claim` works on a Confluence page, and `key rotate` reads the page and re-keys it. Without the flag the claim is plain, even with a key set.
- [ ] A token with scopes reads the real test page. The token goes to the site and `api.atlassian.com`, and nowhere else.

**PR 4**
- [ ] A system and an extension each work through `command`, with `{input}` replaced and no shell. `tools.odt` reads `.odt`, `tools.docx` replaces the built-in reader, and `.odt` as a key exits 2 with its message.
- [ ] A failing or silent command exits 2 with its message.
- [ ] A misspelled `tools:` key is still refused.

**PR 5**
- [ ] `cite add docs/x.md:9 confluence:12345:2` writes `repo: confluence`, and `check` classifies it.
- [ ] A missing source page is `source-missing`, and its advice names the token before removal.

**Every PR**
- [ ] `docs/proposals/0138-citations-for-pages-outside-git.md` and its README row land in PR 1. The `Status:` line turns `Implemented` in PR 5.
- [ ] The cite CLI, configuration and citations reference pages describe what shipped, and `docs:check-cli` covers `show`.
- [ ] PR 3 adds a set-up page, "Cite from Confluence and Word", and journey M36.
- [ ] The dogfood output is in the PR description.
