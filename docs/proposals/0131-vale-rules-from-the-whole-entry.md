# 0131: Vale rules from the whole term entry

- **Status:** Implemented (#314)
- **Serves:** Maya · M9, "Keep the terms and the docs in step", here through
  a Vale runner that lints a docset against an exported termbase.
- **Depends on:** Two earlier proposals.
  - [0052](0052-term-domain.md) § 6 writes the `Terms` style from the labels.
  - [0084](0084-tbx-lossless-and-multilingual-terms.md) reads every
    TBX-Basic category into a named field, so the facts below already reach
    the record.
- **Extends:** 0052 § 6, from the labels to the whole entry. 0052 stays as
  written.
- **Touches:** The term code, in `src/term/core/writers/vale.ts`, the TBX
  reader and model, `src/term/core/readers/normalize.ts`,
  `src/term/commands/write.ts`, `src/term/cli.ts` and the pretty reporter.
  The new `src/meta/schemas/terminology{,-strict}/1.3.0.json` and the schema
  registry. Fixtures under `test/fixtures/term/`, and the terminology, CLI,
  set-up and schema reference pages.
- **Verdict:** `manni term write -f vale` reads four facts beyond the labels.
  They are a designation's casing and the scopes a term's casing rules skip.
  The others are the phrases where a deprecated name is correct, and a retired
  label with no replacement. A new `--project-subset` flag writes one collection's terms.

## Problem

Maya's Vale runner exports the approved termbase as TBX-Basic v3. It runs
`manni term write terms.tbx -f vale -o styles/` and lints the docs with
`Terms`. The writer reads only `label`, `alt-labels` and `hidden-labels`, so
the style gets five things wrong.

- It fails `# Sign In to Acme` and `**Sign In**` on `Terms.Lowercase`. A
  button label and a title-case heading are both correct.
- It flags `SAML token` when `token` is deprecated.
- It never checks `API`. An all-caps designation gets no casing rule, so `api`
  passes.
- It cannot ban a term with no replacement, such as `Project Falcon`. The label
  is what every other spelling is swapped to.
- It applies a term kept for the `api-docs` collection to every collection.

Each false alert is one an agent then "fixes" into wrong prose, or one a writer
learns to ignore. The termbase already carries most of what the style needs.
`termLocation` marks a UI label, `administrativeStatus` marks a retired name,
and `projectSubset` marks a collection. Three facts have no TBX category, so
they need private ones.

## Decision

1. **Three private categories, named for what reads them.**
   `x-casingExemptScope` reads into `casing-exempt-scopes`, `x-allowedPhrase`
   into a designation's `allowed-phrases`, and `x-casing` into its `casing`.
   The first draft named the scope field `x-ignoreScope`. "Ignore" reads as
   "skip every rule", and the field skips only the casing rules. A file that
   uses them is a private extension of TBX-Basic. manni does not check the
   dialect name in the header, so an exporter can keep `type="TBX-Basic"`.
2. **A `term-location` exempts the term in bold.** A designation with a
   `term-location` names a UI element, and a UI label is written in bold.
   The writer adds `strong` to the term's exempt set. It is detected, with no
   switch.
3. **Banned terms share one generic file.** A label whose designation says
   `deprecated` or `superseded`, on an entry with no alt-labels, goes to
   `Terms/Banned.yml`. Its message is `Don't use '%s'.` The entry's note stays
   out of the message.
4. **`term check` on a banned entry does not change.** `deprecated-label`
   still warns. Silencing it is a separate change, if anyone wants it.
5. **`--project-subset` filters every format.** It is a write filter, not a
   Vale option, so `-f json` honours it as `-f vale` does. A
   `--customer-subset` waits until someone needs it.
6. **Regular inflections wait for Vale.** manni does not generate English
   plurals or verb forms. Vale 3.25 adds an `affix` mechanism for that.
7. **No variant pairing in `Deprecated`.** `tokens` still swaps to `API key`,
   not to `API keys`. A hidden-label swaps to its entry's label, as it always
   has.
8. **A bad value stops the write.** A `casing` outside the enum, an exempt
   scope outside the list, and an allowed phrase without its designation each
   exit `2`. The three get one rule. A warning that skips the value would
   write a style that quietly differs from the termbase.

## Spike: Vale 3.20.0 and 3.23.0

The rule shapes come from real runs of Vale 3.20.0 and Vale 3.23.0. The rule
was a `substitution` with `\bsign in\b: "[Ss]ign in"`. Each cell reads
3.20.0, then 3.23.0. "Flag" means Vale flagged `Sign In` there, and "pass"
means it did not.

| Rule `scope:` | heading | `**Sign In**` | `` `Sign In` `` | list | table cell | paragraph |
|---|---|---|---|---|---|---|
| none | flag / flag | flag / flag | pass / pass | flag / flag | flag / flag | flag / flag |
| `~heading` | pass / pass | flag / flag | pass / **flag** | flag / flag | flag / flag | flag / flag |
| `~heading & ~strong` | pass / pass | **flag** / pass | pass / **flag** | flag / flag | flag / flag | flag / flag |
| `~heading & ~strong & ~code` | pass / pass | **flag** / pass | pass / pass | flag / flag | flag / flag | flag / flag |
| `~list & ~table.cell` | flag / flag | flag / flag | pass / **flag** | pass / pass | pass / pass | flag / flag |
| `strong` | pass / pass | flag / flag | pass / pass | pass / pass | pass / pass | pass / pass |

Three results set the design.

- **A default rule skips inline code on both versions.** So the unscoped files
  keep the shape they had.
- **On 3.23.0, a negated `scope:` drops that skip.** Every scoped chain
  therefore ends in `~code`, which restores it.
- **On 3.20.0, a negated inline scope does nothing.** `~strong`, `~emphasis`
  and `~link` silence nothing there. Block scopes such as `~heading`, `~list`,
  `~table.cell`, `~blockquote` and `~alt` work on both versions. So the bold
  exemption needs Vale 3.23.0 or later, and the docs say so.

A positive scope such as `strong` reaches only that construct, so it cannot
express "everywhere except". A real-Vale test in
`test/term/vale-writer.test.ts` runs a sentence page against the style when
Vale 3.23.0 or later is on PATH, and skips otherwise.

| Sentence | 3.20.0 | 3.23.0 |
|---|---|---|
| `Click **Sign In**.` | `Terms.Lowercase-heading-strong` | pass |
| `## Sign In to Acme` | pass | pass |
| `Sign in to continue.` | pass | pass |
| `Then Sign In again.` | `Terms.Lowercase-heading-strong` | `Terms.Lowercase-heading-strong` |
| `Pass the SAML token.` | pass | pass |
| `Pass the token.` | `Terms.Deprecated` | `Terms.Deprecated` |
| `Copy the tokens.` | `Terms.Deprecated` | `Terms.Deprecated` |
| `Project Falcon ships soon.` | `Terms.Banned` | `Terms.Banned` |
| `Call the api.` | `Terms.Casing` | `Terms.Casing` |
| ``Type `Sign In` in the box.`` | pass | pass |

## Worked example

The runner's termbase holds four entries. `sign in` is a button label with
`casing-exempt-scopes: heading`. `API key` has the deprecated `token`, with
`SAML token` allowed. `Project Falcon` is deprecated with no replacement. `API`
says `casing: exact` and belongs to the `api-docs` project subset.

```console
$ manni term write terms.tbx -f vale -o styles/ --project-subset api-docs
$ vale docs/api/quickstart.md

 docs\api\quickstart.md
 5:46  error    Write 'Sign In' in lowercase, except to start a sentence.  Terms.Lowercase-heading-strong
 7:31  warning  Use 'API key' instead of 'token'.                          Terms.Deprecated
 9:1   error    Don't use 'Project Falcon'.                                Terms.Banned
 9:37  error    Use 'API' instead of 'api'.                                Terms.Casing

✖ 3 errors, 1 warning and 0 suggestions in 1 file.
```

That run is Vale 3.23.0. The heading, `**Sign In**`, `Sign in to continue.`
and `Pass the SAML token.` print nothing. With `--project-subset guides` the
style holds no `\bapi\b` swap, so `Call the api.` passes there.

## Interface

### TBX input

The Vale writer now reads two TBX-Basic categories it skipped before,
`termLocation` and `administrativeStatus`. The write command reads
`projectSubset`. Three private categories are new.

| Category | Level | Value | Record field |
|---|---|---|---|
| `<descrip type="x-casingExemptScope">heading</descrip>`, repeatable | any | a scope from the list below | `casing-exempt-scopes` |
| `<descrip type="x-allowedPhrase">SAML token</descrip>`, repeatable | termSec | a phrase holding the term and one more word | `designations[].allowed-phrases` |
| `<termNote type="x-casing">exact</termNote>` | termSec | `exact` or `sentence-start` | `designations[].casing` |

The scopes a casing rule may skip are `heading`, `heading.h1` to `heading.h6`,
`table.header`, `table.cell`, `list`, `blockquote`, `strong`, `emphasis`,
`link` and `alt`. Each one silenced exactly its own construct on Vale 3.23.0.

`-f tbx` and `-f tbx3` write all three back in canonical position. A DCT-style
file spells them in DCA form, because no module namespace declares them.

### The record, before and after

Terminology 1.3.0 is an additive minor version, with a strict 1.3.0 beside it.
Every 1.2.0 page is valid 1.3.0. Before, in 1.2.0, the TBX reader kept
`x-casing` as raw XML:

```yaml
id: api
label: API
concept-entry:
  project-subsets: [api-docs]
designations:
  - term: API
    tbx-elements:
      - '<termNote type="x-casing">exact</termNote>'
```

After, in 1.3.0:

```yaml
id: api
label: API
concept-entry:
  project-subsets: [api-docs]
designations:
  - term: API
    casing: exact            # optional. exact | sentence-start. Overrides the inferred casing rule.
---
id: sign-in
label: sign in
concept-entry:
  casing-exempt-scopes: [heading]   # optional, string or list, valid at any level.
designations:
  - term: sign in
    term-location: pushButton       # existing field. Also exempts the term in **bold**.
    casing: sentence-start
---
id: api-key
label: API key
hidden-labels: [token]
designations:
  - term: token
    allowed-phrases: [SAML token]   # optional, string or list. Phrases where this designation is correct.
```

Markdown and YAML term pages set the same fields in frontmatter. The open
vocabulary closes `casing` to its two values. The Vale writer reads
`casing-exempt-scopes` at the root and in `concept-entry`.

### Commands

One new option on `manni term write`.

| Option | Meaning |
|---|---|
| `--project-subset <name>` | Write only the entries whose `project-subsets`, at the root or in `concept-entry`, include `<name>`, plus those with none. One name, given once, matched exactly. Needs `-f`. Applies to every format. |

The help line reads
`--project-subset <name>  write only entries for this project subset, plus entries with none (needs -f)`.

```text
manni term write terms.tbx -f vale -o styles/                      # every entry, with the new rules
manni term write -f vale                                           # paths from manni.config.yaml, styles directory from Vale
manni term write terms.tbx -f vale -o styles/ --project-subset api-docs
manni term write terms.tbx -f vale -o styles/ --project-subset api-docs --check     # CI: exit 1 when styles/Terms is stale
manni term write terms.tbx -f json -o build/api-terms.json --project-subset api-docs # the filter is not Vale-only
manni term write terms.tbx -f vale -o styles/ --project-subset api-docs --sort file --dry-run   # every option
```

### Messages

Each goes to stderr with exit `2`. The prefix is `manni:`.

```text
manni: --project-subset needs -f <format>. An in-place write would delete the entries it leaves out.
manni: term "api": casing "Exact" must be exact or sentence-start.
manni: term "sign-in": casing-exempt-scopes "headings" is not a scope Terms can skip. Use one of: heading, heading.h1, heading.h2, heading.h3, heading.h4, heading.h5, heading.h6, table.header, table.cell, list, blockquote, strong, emphasis, link, alt.
manni: term "api-key": allowed phrase "token" must hold "token" and at least one other word.
manni: the acronym "LOWERCASE-HEADING" would replace Terms/Lowercase-heading.yml. Rename the alt-label.
```

The three value errors come from `-f vale`. `manni meta validate` with
`manni:terminology:1.3.0` also refuses a bad `casing`, through the enum. A
filter that matches nothing writes an empty style and removes stale marked
files, as an empty set did before. It prints no message.

### Output shapes

A set that uses none of the new fields writes the same `Terms/` as 4.33.0. A
test pins that against the existing golden.

- **Casing choice.** `casing: exact` goes to `Casing.yml`, all caps included,
  as `\bapi\b: API`. `sentence-start` goes to `Lowercase.yml` when the
  designation is all lowercase, and to `SentenceStart.yml` otherwise. Without
  `casing`, the choice is inferred as before.
- **Exempt scopes.** A term's exempt set is its `casing-exempt-scopes` at the
  root and in `concept-entry`. It gains `strong` when any designation has a
  `term-location`. The set reaches only the term's `Casing`, `Lowercase` and
  `SentenceStart` swaps. Swaps group by set. The empty set is the unscoped
  file, and any other set writes `<Rule>-<scopes>.yml`, with the scopes sorted
  and `.` written `-`. Its `scope:` is `~<a> & ~<b> & ~code`. These names join
  the acronym collision guard.
- **Allowed phrases.** Each is regex-escaped into `exceptions:` on the file that
  holds the designation's swap, sorted and deduplicated. `Deprecated.yml` gets
  `exceptions: [SAML token, SAML tokens]`.
- **Banned.** The label and its hidden-labels go to `Terms/Banned.yml`, with
  `extends: existence`, `message: "Don't use '%s'."`, `level: error`,
  `ignorecase: true`, `nonword: true` and a `tokens:` list. Its allowed phrases
  become `exceptions:`. A banned entry gets no casing, acronym or Deprecated
  swap.
- **Levels** stay as they were. Casing rules are `error`, `Deprecated` is
  `warning` and `Banned` is `error`. A `.vale.ini` level override such as
  `Terms.Lowercase = warning` does not reach `Terms.Lowercase-heading-strong`,
  so a runner names each scoped file.
- **`dropped`** no longer reports `designations`, `concept-entry`,
  `project-subsets` or `casing-exempt-scopes` for `-f vale`, because the style
  reads them.

### Programmatic API

`src/index.ts` does not change. In `src/term`, `TERM_AUX_FIELDS` gains
`casing-exempt-scopes`, `TERM_DESIGNATION_FIELDS` gains `casing` and
`allowed-phrases`, and `runWrite` takes an optional `projectSubset`.

## Known limits

- **Bold, emphasis and links need Vale 3.23.0.** On Vale 3.20.0 the scoped
  file still flags `**Sign In**`.
- **An exception holds for its whole file.** Vale reads `exceptions:` per rule,
  so an allowed phrase silences any swap of that file inside the phrase.
- **A designation-level `casing-exempt-scopes` is held, not read.** The record
  accepts it at every level and TBX round-trips it. The Vale writer reads the
  root and `concept-entry`.
- **Inflections are listed by hand.** `token` and `tokens` are two
  designations, as decision 6 says.

## Rejected

- **`x-ignoreScope` and `ignore-scopes`.** The names promise more than the
  field does, as decision 1 says.
- **A switch for the bold exemption.** A `term-location` already says the term
  is a UI label. A second key for the same fact is one more thing to keep in
  step.
- **The entry's note in the Banned message.** A note is written for a
  terminologist and often runs to a paragraph. One generic message reads
  cleanly in every alert.
- **Per-swap scopes in one file.** Vale applies `scope:` to a whole rule, so a
  term with a different exempt set needs a file of its own.
- **A positive scope list, such as `paragraph & ~strong & ~code`.** It misses
  lists and table cells, where a casing error is still an error.
- **A new dialect name in the header.** Nothing manni reads depends on it, and
  an exporter's other consumers may expect `TBX-Basic`.
- **A warning that skips a bad value.** Decision 8 explains why one rule exits
  `2` for all three.

## Verification

`npm run typecheck`, `npm run lint`, `npm test` and `npm run build` pass.

- `test/term/readers-tbx.test.ts` reads `vale-fields.tbx` to its
  `.expected.json`, with the three fields named.
- `test/term/tbx-round-trip.test.ts` writes them back through `-f tbx3`.
- `test/term/vale-writer.test.ts` holds the goldens under
  `test/fixtures/term/writers/vale-fields/`, each refusal, and the real-Vale
  sentence table.
- `test/term/commands.test.ts` and `test/term/cli.integration.test.ts` cover
  `--project-subset`, its refusal without `-f`, and `-f json`.
- `test/registered-vocabularies.test.ts` and `test/term/vocabulary.test.ts`
  cover terminology 1.3.0 and its strict overlay.

### Dogfood

```text
node dist/cli.js term write -f vale -o .vale/styles --check   # exit 0: the repo's own style is unchanged
node dist/cli.js term check                                   # unchanged findings
node dist/cli.js meta validate                                # docs frontmatter
vale docs/proposals/0131-vale-rules-from-the-whole-entry.md   # 0 alerts
```

## Acceptance checklist

- [ ] The spike matrix and sentence table are in the pull request, and the
      `scope:` form and exempt-scope list in the code match them.
- [ ] Every existing reader, round-trip and Vale golden passes unchanged. The
      4.33.0 Vale golden is byte-identical.
- [ ] `vale-fields.tbx` reads to its `.expected.json` and round-trips through
      `-f tbx3`.
- [ ] `terminology/1.3.0.json` and `terminology-strict/1.3.0.json` exist, and
      `casing` is an enum.
- [ ] `-f vale` writes `Casing.yml`, `Lowercase-heading-strong.yml`,
      `Deprecated.yml` and `Banned.yml` to match the goldens.
- [ ] The real-Vale sentence table passes on Vale 3.23.0.
- [ ] `--project-subset` without `-f` exits `2` with the message above, and
      with `-f json` it filters too.
- [ ] Each of the three bad values exits `2`, naming the term and the value.
- [ ] `manni term check` output on the repo's own glossary is unchanged.
- [ ] `docs:check-cli` passes, and the terminology, CLI, set-up and schema
      pages are updated.
