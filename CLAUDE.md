# CLAUDE.md

Guidance for agents working in this repository.

## What manni is

One npm package, `@hawkeyexl/manni`, and one bin, `manni`, with one subcommand per tool in the
family. Today that is `manni meta`, the metadata tool, published as `docmeta`
until 4.13.1. The other tools (docevals, lint, tracevals, graph) are folded in
one at a time, each on its own branch, merged only when production-ready.
Proposal 0033 is the record.

Every command reads `manni <domain> <subcommand> [<subcommand>] [<arguments>]`.
A domain is a tool: `manni meta validate docs/`, `manni meta schemas vendor`
and, once it lands, `manni a11y check <url>`. Or it is a family resource with
verbs: `manni key set` writes the encryption key every tool reads. Proposal
0034 states the grammar and what it rules out, and proposal 0045 adds the
family resource.

`manni meta` is a TypeScript CLI that validates the **presence and format** of
document metadata (frontmatter / headers) against **JSON Schema**, built for
CI. The pipeline is: load files → extract metadata (format-specific) → resolve a
schema set per file → validate → report. Everything after extraction operates on
the generic `ExtractedMetadata` shape, so new input formats never touch
validation, schema resolution, or reporting.

Key layers:
- `src/cli.ts`: the `manni` umbrella. Builds each tool's commander program and
  mounts it under its name. Owns nothing else.
- `src/docmeta.ts`: the `docmeta` bin. The metadata tool's program under its
  old name, for scripts written before the rename.
- `src/shared/`: what every tool uses. It holds family config discovery
  (`config-file.ts`: one `manni.config.yaml`, one top-level key per tool),
  `warn()` (stderr, said once) and the `ToolError` base. It also holds the bin
  runner (`run.ts`, which owns the exit-code contract) and the program name
  the stderr prefix follows. The family encryption key and its one ciphertext
  format are here too (`encryption-key.ts`, `encryption.ts`).
- `src/meta/`: the metadata tool.
  - `src/meta/extractors/`: per-format metadata extraction behind the
    `MetadataExtractor` interface (`src/meta/types.ts`). New formats are an
    isolated change to one file plus registration in `extractors/index.ts`.
  - `src/meta/commands/`: command cores (`validate`, `get`, `query`, `fill`,
    `schemas`), kept free of CLI/IO plumbing so they can be unit-tested directly.
  - `src/meta/cli.ts`: thin commander wrapper over the command cores, exported
    as `buildProgram()` and mounted by `src/cli.ts`. No entry point of its own.
  - `src/meta/core/`: file resolution, config, schema resolution, validation.
  - `src/meta/reporters/`: output formatting (pretty / json / github / sarif / junit).
- `src/a11y/`: the accessibility tool, `manni a11y check`.
  - `src/a11y/core/`: URL normalization and host scope, sitemap discovery
    (`robots.txt` `Sitemap:` lines, then `/sitemap.xml`), the same-host crawl,
    the Playwright analyzer (the browser seam, behind `PageAnalyzer`), and the
    `a11y:` config loader.
  - `src/a11y/commands/`: the `check` command core, free of CLI/IO plumbing.
  - `src/a11y/reporters/`: output formatting (pretty / json / github).
  - `src/a11y/cli.ts`: thin commander wrapper exported as `buildProgram()` and
    mounted by `src/cli.ts`. No entry point of its own.
- `src/cite/`: the citation tool, `manni cite check`, `add`, `update`,
  `remove`, `history` and `show` (proposal 0044). A citation pins a sentence to source lines by a hash and a
  commit, and `check` classifies each pin from git alone.
  - `src/cite/core/`: page and inline-statement parsing, the claim search, the
    hashing rule, source resolution through git, the classifier, and the
    `cite:` config loader.
  - `src/cite/readers/`: how a file's bytes become the text a pin covers. A Word
    document is read as one line per block (proposal 0138). The formats only
    `cite` reads are listed in `src/shared/cite-only.ts`, so the other tools
    leave them alone. A Confluence page, a Notion page, and any format or system
    with a `tools.<name>.command`, is read through `src/cite/core/systems.ts`.
    `answers.ts` holds the token, request and line rules those two readers share.
  - `src/cite/commands/`: the command cores, free of CLI/IO plumbing.
  - `src/cite/reporters/`: output formatting (pretty / json / github).
  - `src/cite/cli.ts`: thin commander wrapper exported as `buildProgram()` and
    mounted by `src/cli.ts`. No entry point of its own.
- `src/lint/`: the structure tool, `manni lint check` and `manni lint structure`,
  plus `templates` and `tools` (proposal 0050). A verb names the **job** being
  checked; the **tool** answering it is named in config, and lint's own engine
  is `manni`. `check` runs every configured job.
  - `src/lint/core/`: template resolution and routing, the structure rules, the
    template registry, and the `lint:` config loader.
  - `src/lint/parsers/`: per-format document trees behind `DocumentParser`
    (markdown, mdx, html, asciidoc, rst, xml).
  - `src/lint/commands/`: the command cores, free of CLI/IO plumbing.
  - `src/lint/reporters/`: output formatting (pretty / json / github / sarif / junit).
  - `src/lint/cli.ts`: thin commander wrapper exported as `buildProgram()` and
    mounted by `src/cli.ts`. No entry point of its own.
  - `templates/lint/tgdp/`: the built-in TGDP templates, pinned to a release and
    watched by `npm run check:tgdp-pin`.
- `src/docevals/`: the evals tool, `manni docevals run`, `list`, `generate`,
  `fill`, `promote`, `calibrate`, `init` and `review` (proposal 0048). It runs
  deterministic and LLM-as-judge evals declared in page frontmatter. Its own
  `src/docevals/CLAUDE.md` holds the tool's invariants.
  - `src/docevals/core/`: discovery, page resolution against the evals draft,
    the engine pipeline and the `docevals:` config loader.
  - `src/docevals/graders/` and `src/docevals/judge/`: the deterministic
    graders and the LLM judge, which takes its providers from
    `src/shared/providers.ts`.
  - `src/docevals/commands/` and `src/docevals/reporters/`: the command cores
    and the output formats.
  - `src/docevals/cli.ts`: thin commander wrapper exported as `buildProgram()`
    and mounted by `src/cli.ts`. No entry point of its own.
- `src/graph/`: the knowledge-graph tool, `manni graph build`, `check`, `fill`,
  `query`, `stats`, `search`, `traverse`, `embed`, `export` and `init`
  (proposal 0051). It derives RDF from frontmatter, links, headings, code
  blocks and git history, and checks the result against SHACL shapes. Its own
  `src/graph/CLAUDE.md` holds the tool's invariants.
  - `src/graph/core/`: the harvest and derivation, the SHACL check, the graph
    store, git history, and the `graph:` config loader.
  - `src/graph/commands/` and `src/graph/reporters/`: the command cores, free
    of CLI/IO plumbing, and the output formats.
  - `src/graph/llm/`: the provider seam, prompt and cache `manni graph fill`
    uses. It takes its providers from `src/shared/providers.ts`.
  - `src/graph/runtime/` and `src/graph/embed/`: the two `platform: neutral` entry
    points published as `@hawkeyexl/manni/graph/runtime` and `/graph/embed`. They run
    in a browser, so a `node:` import reaching either is a bug the
    bundle-purity test catches.
  - `src/graph/cli.ts`: thin commander wrapper exported as `buildProgram()` and
    mounted by `src/cli.ts`. No entry point of its own.
  - `shapes/graph/`: the bundled SHACL shapes `graph check` validates against,
    shipped in the package. `ns/graph/`: the namespace document each version of
    the `graph:` prefix dereferences to, copied to `docs/public/graph/ns.ttl`.
- `src/tracevals/`: the session-adherence tool, `manni tracevals run`,
  `calibrate`, `fill`, `capture` and `list` (proposal 0049). It grades a
  Claude Code session against the artifacts that governed it. Those artifacts
  are `CLAUDE.md`, skills, subagents and slash commands, and they declare their
  evals in the registered `manni:artifact-evals` vocabulary.
  Its own `src/tracevals/CLAUDE.md` holds the tool's invariants.
  - `src/tracevals/trace/` and `src/tracevals/artifacts/`: reading a session
    transcript and finding the artifacts it ran under.
  - `src/tracevals/evals/` and `src/tracevals/core/`: reading each artifact's
    `metadata.evals` block, planning the evals, the engine and the
    `tracevals:` config loader.
  - `src/tracevals/capture/` and `src/tracevals/fill/`: the session manifest
    the hook writes, and the authoring path that proposes evals.
  - `src/tracevals/graders/` and `src/tracevals/judge/`: the deterministic
    graders and the LLM judge, which takes its providers from
    `src/shared/providers.ts`, as docevals does.
  - `src/tracevals/commands/` and `src/tracevals/reporters/`: the command
    cores and the output formats.
  - `src/tracevals/cli.ts`: thin commander wrapper exported as
    `buildProgram()` and mounted by `src/cli.ts`. No entry point of its own.
- `src/vector/`: the embedding domain, `manni vector build` and `search`
  (proposal 0128). `build` runs graph's build and search index in memory,
  then embeds each language's index into a sidecar beside it. `search` is
  graph's search core under its vector leg alone. It reads its own `vector:`
  section, and the codec and embedder stay in `src/graph/`.
- `src/key/`: the family key's domain, `manni key set` and `manni key rotate`
  (proposal 0045). It owns no cryptography. `rotate` orchestrates meta's and
  cite's re-encryption, and the one ciphertext format lives in
  `src/shared/encryption.ts`.
- `src/site/`: the docs site's domain, `manni site start`, `build` and
  `preview` (proposal 0082). It detects the site's framework and runs that
  framework's own commands. `site.commands` overrides any of them.
  - `src/site/core/`: the `site:` config loader, the framework table and
    site search (`detect.ts`), the long-running child runner, and the
    built-in static server `preview` uses for frameworks without one.
  - `src/site/cli.ts`: thin commander wrapper exported as `buildProgram()`
    and mounted by `src/cli.ts`. No entry point of its own.
- `src/strategy/`: the content-strategy domain, `manni strategy list`, `get`
  and `check` (proposal 0102). A record is a page declaring `type: audience`,
  `type: persona` or `type: journey`, and `check` holds each page's
  `audiences:`, `personas:` and `journeys:` to the records. It also holds
  each journey's `steps:` to the pages they name (proposal 0106).
  - `src/strategy/core/`: the `strategy:` config loader, the set loader, which
    reads sidecars through meta's page view, the rules, and severity. The
    step resolver, `steps.ts`, maps a `/` route through graph's
    `resolveRoute`.
  - `src/strategy/commands/`: the command cores and the findings adapter,
    free of CLI/IO plumbing.
  - `src/strategy/reporters/`: output formatting (pretty / json / github /
    sarif / junit).
  - `src/strategy/cli.ts`: thin commander wrapper exported as
    `buildProgram()` and mounted by `src/cli.ts`. No entry point of its own.
- `src/family/`: the two family verbs, `manni check` and `manni status`
  (proposal 0078). It owns in-play detection, Claude Code hook-envelope
  detection and the orchestration of the domains' command cores. It owns no
  checks of its own, and `src/cli.ts` mounts its two commands. By hand and in
  CI, `check` also rolls every check's findings up by the personas and
  journeys their pages serve (0109). The roll-up is the strategy domain's.
- `plugin/manni/`: the Claude Code plugin. SessionStart runs
  `manni tracevals capture` and `manni status`, and PostToolUse and Stop run
  `manni check`. A PostToolUse hook on `Read` runs `hooks/page-metadata.mjs`,
  which hands the agent a collection page's `meta get --all-fields` values
  on its first read and again when they change. For a page that names
  strategy records, it also names each record by type, id and file. That
  reply stays under Claude Code's limit. Its MCP server, `graph` in
  `.mcp.json`, is `hooks/graph-server.mjs`. Where collections exist, it runs
  `manni graph serve --publish -i <plugin data>/graph/<hash>`, so a session
  never writes beside `graph.out`, and elsewhere it offers no tools
  (proposals 0103 and 0110). Its skills are `setup`, `check`, `fix` and `evals`. The
  marketplace is `.claude-plugin/marketplace.json`. Hooks and skills go
  through `hooks/manni.mjs`, which runs this checkout's own `dist/cli.js`
  here, so this repo enables the plugin in `.claude/settings.json`. Run
  `npm run build` after a change, or the hooks check with the old build.
- `src/index.ts`: the programmatic API, re-exporting `src/meta/index.ts`.

The metadata tool's tests stay flat under `test/`; each later tool adds
`test/<tool>/`, and `test/a11y/` is the first of those. `test/graph/` splits
into `unit/`, `integration/`, `real/` (run by `npm run test:graph:real`) and
`fixtures/`.

### Folding a tool in

Each tool lands on its own `tool/<name>` branch (never `feat/…`, which
`.releaserc.json` treats as a prerelease channel and publishes on every push).
Its sources go to `src/<tool>/`, importing the metadata library by relative
path (`../meta/index.js`). Its `cli.ts` exports `buildProgram()` and has no
entry point, and its error class extends `ToolError`. It reads its own key of
`manni.config.yaml` through `src/shared/config-file.ts`, and its stderr prefix
comes from `programName()`. The umbrella mounts it with `addCommand`. The
import commit cites the source repository and SHA. A new domain also ships a
`docs/src/content/docs/<domain>/` section with at least an overview page and a
`reference/cli.mdx` page. `docs:check-cli` is extended to verify that reference
page against the domain's commander program, as it already does for `meta`.

## Working agreements

These are project preferences. Follow them unless the user says otherwise.

### Commands must have parallel behaviors

Every subcommand should expose a **consistent surface**. When one command gains
an input affordance, the others should match it (where it makes sense). Concrete
baseline shared by `validate`, `get`, and `fill`:

- Targets are **positional** `[paths...]`: files, directories, and globs.
- `-` reads **stdin** (requires `--as <format>` to pick an extractor). It is one
  more input, processed *alongside* any named paths, never instead of them.
- `paths:` from `manni.config.yaml` is the **fallback** when no positional
  paths are given.
- No inputs and no config is an **operational error** (`DocmetaError`, exit 2),
  not silent empty output.
- Shared flags use the same names/semantics: `--as`, `--ext`, `--exclude`,
  `-c/--config`, `-f/--format`.

Do not introduce per-command input conventions (e.g. an `--in` option on one
command but positional paths on another). If a parser limitation forces a
difference, prefer changing how the *other* argument is supplied rather than
breaking parity.

Do not add a deprecated alias to soften a rename unless asked. Breakage is not
free here. manni meta is past 1.0 and published to npm, and semantic-release turns
a breaking change into a major release. That costs the version number and a
release note. The objection to an alias is a different one. An alias is a
permanent second surface for one command, which is what "commands must have
parallel behaviors" exists to prevent. When a rename is right, make it and mark
the commit `feat!:` / `BREAKING CHANGE:` so the release says so.

### Every command lives under a domain

The umbrella in `src/cli.ts` owns two family verbs, `check` and `status`, and
no flags beyond `--version` and `--help`. A domain is a tool mounted with
`addCommand`, and its verbs are subcommands of the domain. A third level groups
related verbs under a noun, as `meta schemas vendor` does. Apart from the two
family verbs there are no top-level verbs, and there are no domain-less
aliases. `manni validate` is not a shortcut for `manni meta validate`. When
someone types it, the umbrella's only job is to say where the command went.

`check` and `status` are the only two top-level verbs, and proposal 0078 is the
record. One command has to run everything a repo set up, the same for a person,
CI and an agent, and no single domain owns that. They call the domains' command
cores in-process and own no checks of their own, as `key rotate` does. A third
top-level verb needs a proposal that supersedes 0078.

One thing does not fit. `manni meta docs/` runs `validate`, because
`docmeta docs/` did and the scripts written against it are honored. That
default subcommand is grandfathered from docmeta and is not a pattern a new
domain copies. A domain with one verb still spells the verb.

The reason is that two more domains are about to land on their own branches.
A grammar that lives only in `src/cli.ts` gets re-derived, slightly
differently, by every branch that mounts one. Proposal 0034 is the record.

**Shared concepts use shared values.** A flag or config key two domains both
have carries the same name **and** the same values, defined once under
`src/shared/`. Severity is `notice | warning | error`, from
`src/shared/severity.ts`. A domain whose source speaks another scale maps
onto it and keeps the source's value in a field of its own. a11y does that
with axe's `impact`, and proposal 0035's stress test 10 records why. The
family encryption key is `encryptionKey:` at the top of `manni.config.yaml`,
or `MANNI_ENCRYPTION_KEY`, and every tool reads it through
`src/shared/encryption-key.ts`. An outside tool's settings live the same way,
under `tools.<tool>` at the top level, read through `src/shared/tools.ts`. Each
tool gets a namespace of its own keys, so Vale's config path is
`tools.vale.config`, whichever domain runs Vale.

### Plans show the full interface

A plan for a code change spells out the **user-facing interface**. That means
all of the following, in full:

- every config key, as the YAML a user writes, with its name, type, default,
  whether it is required, and what it does;
- every CLI argument and option;
- every message, with its exit code;
- every output shape the change adds or alters.

Show the config as a before/after document rather than as a type. The
programmatic API, meaning what `src/index.ts` exports, is listed when it
changes. It goes in a rename or addition table, after the user-facing surface,
and never instead of it. Internal types and function signatures are
implementation and stay out of the plan. "Add a flag for X" is a sentence, not
a plan. The review happens on the plan, so anything the plan leaves to be
invented during implementation is something the reviewer never saw. The first
time anyone looks at it is in the diff.

The review is about what a user will type and read, and that is why the split
runs where it does. A plan that opens with twelve interface declarations buries
the two config keys they will actually write, and the interfaces get rewritten
during implementation anyway. What cannot be rewritten cheaply is a config key,
a flag name, or an error message, because those ship.

**CLI plans show examples from minimal to maximal.** A plan that adds or
changes a command carries a ladder of invocations. The first rung is the bare
minimum that does something useful. Then come the common variants (config
fallback, the CI format, the scripting form) and one invocation that uses every
option at once. The last rung is the usage errors with their exact stderr line
and exit code. Each rung shows the command and what it prints. The option table
says what each flag is; the ladder shows whether the flags compose into a
command a person would type. It is where a missing default, an awkward pairing,
or a parity break with `meta` gets caught before it ships.

**Plans carry a worked example.** A plan opens with the pain, the gap or
friction the change closes. After the pain and before the interface, a plan
walks one persona through the change end to end. Name the persona from
`docs/content-strategy/personas/`, and start from a real state, this
repository's own where it can be. Show each command or call they make, in
order, and what each prints or returns. End at the outcome the pain section
promised. The ladder shows that the flags compose. The worked example shows
that the job gets done. It is where a workflow that takes four commands, or an
output missing the one field the persona needed, shows up before review.
Proposal 0090's plan grew `manni graph publish` for exactly that reason.

**Plans verify by dogfooding.** Every plan's verification ends with a step that
runs the finished change on this repository as its first user. That means its
docs, its history, its CI and its site. Tests prove the code against fixtures. The
dogfood step proves the feature against a real corpus nobody arranged for it.
Name the commands, what each should show, and what gets recorded in the PR.
The acceptance checklist carries one item for it, with the output pasted into
the PR description. A step that needs something unreleased, such as another
tool's unmerged branch, says so. It then installs that branch from source in
a temporary directory and runs against it.

**Plans end with an acceptance checklist.** The last section lists every
artifact and behavior that is in place once the plan is fully built. A reviewer
holds the finished branch against it and ticks each item off without rereading
the plan. So each item is a checkable fact about the result, not a task.
"`manni cite check -f sarif` prints SARIF and exits 1 on a drifted pin" is an
item. "Add SARIF output" is not. Cover what is new, what changes and what goes
away:

- each file added, changed or removed, by path;
- each command, flag and config key, with the behavior to observe and its exit
  code;
- each message and output shape from the sections above;
- the tests and fixtures that pin that behavior;
- the dogfood step, with its output pasted into the PR description;
- the obligations this file sets elsewhere, such as the reference page and its
  `docs:check-cli` coverage, a proposal's `Status:` line and the demo video for
  a `feat:`.

The checklist ships with the work. The PR description carries it under
`## Acceptance checklist` as a task list, and the CI review checks the diff
against each item. A plan split across a stack of PRs gives each PR the items
it delivers.

The interface sections tell the reviewer what to approve. The checklist tells
them what to verify. Without it, checking a build means rereading the plan and
searching the diff. The item nobody named, a docs page or a video, is the one
that gets missed.

### One separator per list

A list reaches a command in exactly one of three shapes, and a given flag uses
exactly one of them:

- A positional variadic (`[paths...]`) is space-separated, because that is
  what argv is.
- An option written `<list>` (`--ext`, `--fields`) is comma-separated and
  given once. A second occurrence replaces the first.
- A repeatable option (`--exclude <glob>`, `-s <ref>`) takes one value per
  occurrence and never splits on commas.

A flag that accepts both commas and repeats has two spellings for one thing.
The docs, the tests and the config mapping all pay for the second one. The
same rule applies to any interface a plan defines, CLI or not: pick one
separator per list and name it. It is written down because a plan once mixed
the two on one flag. The fix was cheaper before the flag existed than it would
have been after.

### Interfaces describe the present

A user-facing interface says what the tool does. It never says what it will do,
what is planned, what is deferred, or what has not been built yet.

That covers `--help` text, every command and option description, and anything
printed to stdout or stderr. It covers error messages. It covers the JSON Schema
`description` strings that ship in `src/meta/schemas/`. It covers the published
pages under `docs/src/content/docs/`, plus `README.md` and `action.yml`.

A format that is not read is not listed. A flag that does nothing does not
exist. A reference page documents the command as it runs today. Where a table
would carry a row for something absent, the row is left out, not marked.

Proposals are the exception. That means `docs/proposals/`, and the published RFC
pages under `docs/src/content/docs/**/proposals/`. An ADR log exists to record
what was decided and what comes next. A page soliciting review has to name its
open questions to do its job. So both name future work freely, as do code
comments and tests, which no user reads.

The reason is ownership. A roadmap written into an interface has no owner and
no expiry. It is read as a commitment by the person who hits the gap, and as
documentation by the person who later implements something else. Both are worse
off than if the line had never shipped. The version that does have an owner is
an issue, a proposal, or a milestone, all of which a reader can watch.

### Use subagents liberally to preserve context

The main session is for decisions, review and the final report. Anything that
produces long output or many file reads goes to a subagent that reports a
conclusion, not a transcript. Concretely, exploration sweeps go to an Explore
agent. Each independent implementation chunk of a plan goes to its own agent,
with the plan section pasted in. Each runs its own red/green loop. Long
verification runs (`npm test`, `npm run lint`, a docs build) go to an agent
that reads the log and summarizes it back. And the demo-video pipeline goes to
the producer agent. Do not delegate the things that need the whole picture: the
plan itself, the interfaces between chunks, and the commit and PR text.

A session that reads every test log and every file it edits runs out of room
before the work is reviewed. That is the reason, and the review is the part
that catches mistakes.

### Red/green TDD

Develop test-first:

1. **Red.** Write or adjust tests for the new behavior and run them, and confirm
   they fail for the right reason.
2. **Green.** Implement the minimum to make them pass.
3. **Refactor.** Clean up with the tests as a safety net.

Sometimes a behavior change makes existing tests fail correctly, as when you
remove a flag. Update those tests as part of the red step rather than working
around them.

### Test fixtures per feature

When a feature needs sample input, add a **dedicated fixture** under
`test/fixtures/` rather than embedding large literals in tests or reusing an
unrelated fixture. Keep fixtures minimal and named for what they exercise (e.g.
`bad-timestamp.md`, `missing-type.md`). Inline string content is fine for small
stdin/parse cases.

### Content & documentation work

Before any user-facing writing or docs task, consult `docs/content-strategy/`:

1. Identify the **persona** the page serves: Maya (docs engineer), Devin (CI engineer), Sara (schema author), or Theo (contributor fixing a failure). Each has a record in `docs/content-strategy/personas/`.
2. Find the matching **CUJ** in `docs/content-strategy/journeys/`, one record per journey. `manni strategy list` prints every audience, persona and journey, and `manni strategy get <id>` shows one record and the pages that name it. Structure the content around reaching that outcome, not by document type or Diátaxis category.
3. Say **why** before **how**. Every page opens by telling its reader why the
   page's subject matters to them. Name the failure it catches, the cost of
   skipping it, or the situation that brings them here. Then comes what it is,
   then how. A reference page does it in a sentence, a domain overview in a
   paragraph. The pattern for each page type is in
   `docs/content-strategy/README.md`, under *Say why before how*.
4. Link into the **Reference shelf** (`reference/`) for exhaustive detail (flag tables, config keys, precedence chain). Journey pages explain the path; they don't duplicate reference.
5. Check `information-architecture.md` for the page's place in the content set and its ★ launch status.
6. Every page in `docs/src/content/docs/**` needs `title` and `description` frontmatter.
7. Anything **visual** follows `docs/content-strategy/design.md`, which governs
   the docs site and the demo videos alike. That covers a screenshot, a diagram,
   a code-block style, and an embedded video.

Step 3 comes from readers. In November 2026, Write the Docs members said the
site opened with what and how, and they could not tell what problem manni
solves. A page that only says what a tool does leaves its reader to work out
why they would want it.

### Keep npm at 11.6.3 or newer when changing a dependency

Change dependencies normally, with `npm install <dep>` and a committed lockfile.
This needs npm **11.6.3** or newer. `npm run check:deps` asserts that floor and
auto-runs before `test`, `typecheck` and `build`, so the version cannot drift
back down unnoticed.

At 11.6.2 and below, npm writes an incomplete `package-lock.json`. It drops the
top-level entries for the peer dependencies of an optional package, while
keeping the dependency edges that point at them. Those peers are `@emnapi/core`
and `@emnapi/runtime`, reached through `@rolldown/binding-wasm32-wasi` (vitest →
vite → rolldown). The result installs happily, so nothing looks wrong locally,
and `npm ci` rejects it. Every workflow starts with `npm ci`. So on the next
push build-test, lint, docs and docs-as-tests all go red at once with
`Missing: @emnapi/core@<ver> from lock file`.

**This is not platform-specific**, whatever the symptom suggests. The repo
carried a "splice the lockfile by hand, never regenerate it" rule for a while,
on the theory that `npm install` was broken *on Windows*. It was not. npm 11.6.2
drops those entries on Linux, macOS and Windows alike, and npm 11.6.3 keeps them
on all three. The local npm was 11.6.1, two patch releases below the fix, while
CI's bundled npm was well above it. That is why only CI ever complained.

Regenerating the whole tree is fine again. Hand-splicing is not needed, and it
leaves its own cruft behind. The spliced lockfile had accumulated a stale nested
entry for `conventional-commits-parser` under `git-raw-commits` that a clean
regeneration removes.

Still worth doing after any dependency change: **read the lockfile diff**. A
change that adds packages you cannot name, or removes any, is worth stopping
for. And `npm link` / `npm unlink` rewrite `package-lock.json` as a side effect
of something you ran for another reason. Running the docs-as-tests suite (Doc
Detective) locally needs `npm link`. So check `git status` afterwards, and
`git checkout -- package-lock.json` if it was touched.

### Run `npm ci` first when working in a worktree

Worktrees live at `.claude/worktrees/<name>/`, **inside** the main checkout. A
worktree with no `node_modules` therefore does not fail. Node's resolution walks
up and silently finds the outer checkout's `node_modules`, which belongs to
whatever branch happens to be checked out there. `tsc` and `vitest` then run
against another branch's dependency tree. The type errors and test failures that
come back read exactly like real code bugs. Diagnosing that once cost a detour
through four "pre-existing failures" that were nothing of the kind.

`npm ci` is the fix. It installs *from* `package-lock.json` and never rewrites
it, so it cannot drag an unrelated lockfile change into your branch.

`npm run check:deps` asserts direct dependencies are installed in this checkout
at the locked versions, and names the outside directory when the walk happens.
It also asserts the npm floor from the section above. It runs automatically
before `test`, `typecheck`, and `build`, so both problems now announce
themselves instead of being diagnosed. Before believing any failure that smells
like a dependency, check that it passes.

### Every new feature ships with a short demo video

When a change adds a **feature**, also produce a short demo video suitable for
posting on LinkedIn. Do it as part of the same piece of work, without being
asked.

**When this applies.** Trigger on the commit type, since that is already the
thing semantic-release and commitlint agree on:

| Commit type | Video? |
|---|---|
| `feat:` / `feat(scope):` | **Yes** |
| `fix:`, `perf:`, `refactor:`, `docs:`, `test:`, `chore:`, `ci:`, `build:` | No |

A bug fix does not get a video no matter how significant it felt to write. If a
branch carries both a `feat:` and some `fix:` commits, the feature is what the
video shows. When it is genuinely unclear whether something is a feature or a
fix, ask rather than guessing. The commit type is a release-visible decision
anyway.

**What it shows.** manni meta is a CLI, so the demo is a terminal session, not
slides:

1. the problem, as a real document or repo that is missing something;
2. the new command or flag, typed out and run;
3. the result, including the exit code where that is the point.

Aim for **20–45 seconds**. Use `test/fixtures/` as the material wherever it
fits, so the demo stays true to what CI actually runs. Keep the terminal legible
at phone size, with a large font, short lines, and no scrollback noise. Leave
`--no-color` off, because the color is worth showing. Add a one-line caption per
step rather than narration.

**How it should look.** `docs/content-strategy/design.md` is the spec. It covers
frame, capture geometry, bands, type, timing, and the palette. Read it before
shooting. One rule is least obvious and most often broken. The accent colour may
not be red, green, yellow or cyan, because manni meta's own output already uses all
four to mean something. Two of the first three videos shipped with an accent
that collided with the product output in the same frame.

**How to make it.** The tooling is **not in this repo**. It comes from plugin
skills, which you invoke with the Skill tool. Do not go looking for a vendored
script, and do not hand-roll `ffmpeg` when a skill covers the step:

| Step | Skill |
|---|---|
| Script the 20–45s beat sheet | `writing-toolkit:video-script-writing` |
| Plan the shots, if the feature needs more than one | `writing-toolkit:storyboard-creation` |
| Capture the terminal session | `writing-toolkit:video-recording` |
| Titles, callouts, motion | `remotion-best-practices` |
| Trim and assemble | `writing-toolkit:video-editing` |
| Burn in captions | `writing-toolkit:closed-caption-creation` |
| GIF instead of MP4 | `writing-toolkit:gif-creation` |

`writing-toolkit:video-multimedia-producer` is available as an agent when the
whole pipeline is worth delegating in one go, and
`writing-toolkit:video-multimedia-production-workflow` describes the end-to-end
process.

**Caption it.** LinkedIn autoplays muted, so a demo with no on-screen text reads
as a silent flicker in the feed. Captions or step titles are the only thing most
viewers will read, so they are not optional polish.

If a skill is genuinely unavailable in the session, say so plainly. Hand over
the script plus the exact commands to run, rather than silently skipping the
step or substituting a screenshot.

**Where it goes.** Write to `media/`. **Commit everything there except the MP4.**
The script, transcript, captions, thumbnail, GIF, capture sources and the
Remotion project are the record of how the video was made, and they are small.
The rendered MP4 stays out of git (`.gitignore` covers `media/**/*.mp4`), as do
`media/remotion/node_modules/` and the `media/scratch-*` demo repos, which carry
their own `.git`. Attach the MP4 to the PR, or hand the path to the user.

**Posting is a human action.** Generate the asset and hand it over; never post
to LinkedIn or any other account, and never draft-and-send on someone's behalf.
Writing the suggested caption text is fine and useful. Publishing it is the
user's call, every time.

### Supersede a proposal, never amend it

`docs/proposals/` is an ADR log. Each file records what was decided **at the
time it was written**, on the evidence available then. That makes the wrong ones
as valuable as the right ones. They are the only account of why a decision
looked correct before it wasn't.

So when reality moves past a proposal, **write a new one that supersedes it**.
Do not edit the old file to match what shipped. Rewriting a verdict destroys the
record of the reasoning that produced it, and leaves no trace that the question
was ever open.

0007 is the worked example. It concluded "implement HTML, keep XML and DITA
read-only, permanently", and shipped all three. Both objections behind that
verdict turned out to be answerable. xmldom positions are reconstructible into
offsets, and DITA has a DTD-valid metadata channel in `<prolog>`. The right
response is a superseding proposal that states what changed and why, not a patch
to 0007's title and verdict. Reading 0007 as written is how the next person
learns that "permanently" was a judgment about effort, not a fact about the
format.

A superseding proposal should say what it supersedes, and the superseded one is
left exactly as it was.

The one exception is the `Status:` line, which is an index entry rather than
part of the record. `0004` went `Proposed` → `Implemented (#74)` in the PR that
implemented it, and that is how you find out a proposal was acted on. Mark a
superseded proposal `Superseded by NNNN` and change nothing else: not the title,
not the verdict, not the reasoning, however wrong they read afterwards.

### Pull requests

- **Review your own diff first.** Run the checks, and paste the commands and
  their output into the Testing section. Then review the diff in a fresh
  context: `/code-review`, or a subagent that sees only the diff and
  [REVIEW.md](REVIEW.md). Each finding fixed here saves a review round.
- **Earn the Claude bot's approval.** It approves once no **Important** finding
  is open. It never approves a PR that a bot opened, so Promptless, Dependabot
  and fork PRs need the maintainer. Proposal 0133 is the record.
- **Say what happened to each bot finding.** Before resolving its thread, reply
  with `outcome: fixed`, `wrong`, `intentional` or `didn't matter`, and a reason.
- **Fix a missed bug at the source.** When a bug gets past review, its fix also
  adds a test, a lint rule or a line in `REVIEW.md`, so it can't happen twice.

### Other conventions

- **Strict TypeScript.** `tsconfig` enables strict settings including
  `noUncheckedIndexedAccess`. Avoid unsound casts and non-null assertions; guard
  indexed access and regex capture groups.
- **Type-aware lint.** `npm run lint` runs `typescript-eslint`'s
  `strictTypeChecked` set over `src/` and `test/`. It needs type information, so
  it is slower than a syntax linter, and worth the cost. What it catches that
  `tsc` does not is an *inferred* `any` crossing a boundary, such as a commander
  callback parameter, a `JSON.parse`, or a `ReadableStream<any>`. That never
  appears as the word `any` in the source, so it cannot be grepped for. When a
  rule is genuinely wrong here, turn it off in `eslint.config.js` with a comment
  saying why, rather than scattering inline disables.
- **Conventional Commits.** Commit messages are linted by commitlint and drive
  semantic-release (`fix:` → patch, `feat:` → minor, `feat!:`/`BREAKING CHANGE`
  → major). Scope extractor work as `feat(extractors): …`.
- **clig.dev output discipline.** Primary output to stdout, diagnostics to
  stderr; color only on a TTY and never under `NO_COLOR`/`--no-color`. Exit
  codes: `0` ok, `1` validation failures, `2` operational/usage errors.

## Commands

```bash
npm ci              # first thing in a fresh worktree — see the worktree note above
npm run typecheck   # tsc --noEmit (strict)
npm test            # vitest run (unit + built-bin CLI integration)
npm run test:changed  # only the tests a diff against origin/main reaches; what PR CI runs
npm run build       # tsup -> dist/ (needed before CLI integration tests)
npm run check:deps  # deps installed here, at locked versions (auto-runs before the three above)
npm run lint        # eslint, type-aware (strictTypeChecked) over src/ and test/
npm run test:coverage  # vitest with v8 coverage; reported, not gated
npm run docs:check-cli  # CLI reference must match src/cli.ts
npm run docs:check-action  # Action reference must match action.yml
npm run docs:check-api  # API reference must match the built dist/index.d.ts
npm run docs:check-versions  # version pins copied into README, examples and docs are current
npm run docs:sync-versions   # rewrite the stale ones; the release runs the same rewrite
npm run docs:check-links  # every internal link and anchor in the built site
                        # resolves. Reads docs/dist, so it needs
                        # `cd docs && npm run build` first.
npm run docs:check-docevals  # the evals tool over the whole site, deterministic
                        # evals only, from the root config's docevals: section
npm run docs:check-graph  # build a graph of docs/src/content/docs/graph/ from
                        # the root config's graph: section, check it against
                        # the bundled shapes, and assert the pages'
                        # {page}.meta.yaml manifests reached it. Needs `build`.
node dist/cli.js docevals run --ai-only  # the site's judged evals, on this machine
                        # with llama-cpp and granite-4.1-3b-q2 from the root
                        # config. Local only: CI never runs it, because a CPU
                        # runner takes minutes per judge call and its verdicts
                        # vary between runs. About 20s a page on a GPU. Add
                        # --since origin/<base> to judge only what a branch
                        # changed. Inference runs in a worker process, and a GPU
                        # backend that crashes falls back to the next one
                        # (CUDA, Vulkan, CPU) with one warning. Setting
                        # NODE_LLAMA_CPP_GPU pins a backend and turns that
                        # fallback off.
npm run smoke:lint      # build, then exercise lint's built-in templates through
                        # the real dist/cli.js. The templates are YAML files read
                        # by path at runtime, so a path right in src/ can be wrong
                        # in dist/ with every unit test green. Runs in PR CI.
npm run check:tgdp-pin  # has upstream moved past the TGDP release lint's built-in
                        # templates are pinned to? A report, not a gate — it hits
                        # the network, so it runs weekly, not in PR CI. See
                        # tgdp-pin.yml. Add `-- --strict` to exit 1 when behind.
npm run schemas:check   # published built-in schemas immutable and in sync (local)
npm run schemas:check-published  # ...and the live URLs still serve those bytes.
                        # Hits the network, so it runs on a daily schedule
                        # rather than in PR CI — see published-schemas.yml.

# After editing anything under docs/, run the dogfood check too. manni meta
# validates its own docs, and the Docs deploy is gated on it. No paths and no
# -s: both come from the repo's own manni.config.yaml, so this exercises
# config discovery rather than stepping around it. The override there carries
# two schemas — the house rule (title + description) and the Starlight contract
# this site runs on.
node dist/cli.js meta validate

# The glossary is a termbase, one `type: term` page per term under
# meta/reference/glossary/. This checks it and the `concepts:` other pages
# declare, and the Docs workflow gates on it. Notices never fail it.
node dist/cli.js term check

# The docs pin sentences to this repo's own sources, so a commit that moves a
# cited line drifts them. The Docs workflow gates on this, so it is no longer
# advisory. It fails on an error-severity finding alone, which means
# `source-changed` and the marker, anchor and entry rules. A `source-moved`
# warning or a `claim-moved` notice annotates and passes. `manni cite update`
# rewrites those, and `--accept` re-mints a changed end. The strategy records
# pin their goals and pains to the proposals that measured them, so the same
# gate holds them.
node dist/cli.js cite check

# After changing a term page, regenerate .vale/styles/Terms/ (drop --check) and
# commit it. The Vale gate reads the committed style, and the Docs workflow
# fails when it no longer matches the glossary.
node dist/cli.js term write -f vale -o .vale/styles --check
```

Command cores are tested directly in `test/*.test.ts`; the full CLI is exercised
against the built `dist/cli.js` in `test/cli.integration.test.ts`.

**Editing docs frontmatter is a validation change, not a prose change.** A
`description:` containing `: ` is invalid YAML unless quoted, so a rephrase can
break the parse. Run the dogfood command above before pushing; it is what the
deploy gates on.
