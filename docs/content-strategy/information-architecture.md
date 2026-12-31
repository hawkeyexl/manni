# Information architecture & content set

## IA design principle

The site is organized by user intent, not by document type. Each top-level section maps to a persona's job-to-be-done. The landing page is a router: "What do you want to do?" leads users into the matching track. Reference material is a flat lookup shelf that journeys deep-link into. It supports navigation, and does not drive it.

**Frontmatter requirement:** every page in `docs/src/content/docs/**` must include `title` and `description` in its frontmatter. Authoring agents must not create pages without both fields.

## Domains

manni is one bin with one domain per tool (proposals 0033 and 0034), and the site follows the bin. Thirteen domains ship today, and each has a top-level section of the site: `meta/`, `cite/`, `key/`, `site/`, `a11y/`, `term/`, `strategy/`, `lint/`, `docevals/`, `graph/`, `tracevals/`, `test/` and `vector/`. The same intent-based tree applies inside each. That tree is an overview that routes by job-to-be-done, and journey pages per persona. It ends in a flat reference shelf the journeys deep-link into. The navigation tree and content set below are the `meta/` section, the one with enough pages to need them. Every directory in the mapping table lives under `meta/`.

The `lint/` section is the sixth. It carries four journey pages and a reference shelf. It serves Maya (M10), Devin (D9), Theo (T5) and Sara (S7). Maya holds every page to the shape its doctype promises. Devin runs the CI gate, Theo reads one structure failure, and Sara describes a doctype as a template. Proposal 0050 folded the domain in, and 0061 made the template format a grammar. That is what earned Sara a set-up track. Writing a template is a job with steps now, rather than a key list to read once. The `lint/` content set is below, after `a11y/`.

The `a11y/` section now carries journey pages of its own. It serves Maya (M7, the first local crawl), Devin (D7, the CI gate) and Theo (T3, fixing one violation). Those are the three who already own the same work in `meta/` and `cite/`. Proposal 0035 recorded that a11y had no persona, and no fifth persona was invented to close the gap. The `a11y/` content set is below, beside `cite/` and `key/`.

The `term/` section serves four journeys. Sara defines the terms (S6), Maya keeps the terms and the prose in step (M9), and Devin hands the termbase to localization (D8). Theo fixes the term check that turned his pull request red (T4). Its content set is below `a11y/`.

The `docevals/` section arrived with a strategy of its own, six personas and twelve journeys. Three of those personas were already these people by name, Devin, Sara and Theo. The other three were Priya, Nate and Iris. They are Maya as a platform lead, as the only person writing the docs, and as the one handed a corpus she did not write. They were folded into her record, `personas/maya.md`, rather than added, for the same reason a11y added no persona. The journeys became M11–M15, D10–D11, S8–S11 and T6. M16 was added later, when the eval keys gained a home outside the page. Its content set is below, after `term/`.

The `graph/` section is the eighth. It serves Maya (M18–M20, M27, M29), Devin (D12–D13, D19), Sara (S12) and Theo (T7). Maya sees the docset as a graph, walks what a change affects, and fills the categorization nobody wrote. She also keeps a golden set of the questions readers ask. Devin gates the graph and publishes it. Sara extends the shapes it is checked against, and Theo fixes a red `graph check`. Proposal 0051 folded the domain in. Its content set is below, after `docevals/`.

The `tracevals/` section is the ninth. It arrived as `docevals/` did, with five audiences of its own. They were artifact authors, an eval-standard owner, platform and CI, run triagers, and a toolsmith named Rin. Rin wants the library rather than the binary. Four of the five were already these people by name. Rin was the only genuinely new shape. He is Devin reading the JSON report and calling the namespace export. So he folded into D15 and the API reference rather than becoming a sixth persona. Upstream's nine journeys became M17, M21–M23, D14–D15, S13–S14 and T8. They took the next free ids, because docevals, lint and graph already held the lower ones. Its content set is last, after `graph/`. No per-tool strategy directory came over: the records under `audiences/`, `personas/` and `journeys/` and this file carry the whole family.

The `site/` section is the tenth. Like `key/`, it is a family resource rather than a tool (proposal 0082). The resource is the site itself, which every other domain checks. It serves Maya (M26, running the site locally, and M7) and Devin (D7, the one-command serve step in CI). It serves Theo too (T3, seeing the page in a repository he does not own). It has an overview, a reference page and one journey page. That page is M32, showing readers which sentences are proven (proposal 0095). It is the one path long enough to need a page, because it spans the graph, a rehype plugin and a theme. Its content set is below, after `key/`.

The `family/` section is an eleventh, and it is not a domain. It documents the two top-level verbs, `manni check` and `manni status`, and the Claude Code plugin that runs them (proposal 0078). It serves Devin (D16), who gates every check a repo has set up with one command. It also serves Maya (M24), whose agent keeps the docs green while it writes them. And it serves her in M33, where a red run is ranked by the readers it reaches (proposal 0109). And it serves Sara (S15), who grows the concepts her pages name into a termbase and a checked graph across four domains. Maya and Devin also check a MadCap Flare project with it (M1, M10, M18 and D16, proposal 0125). Its content set is last, after `tracevals/`.

The `test/` section is the twelfth, and the eleventh domain. It serves Devin (D17), who gates the docs' procedure tests with the family's contract. It also serves Maya, who runs the same tests on her machine and reads the failing page and line. And it serves Sara (S19), who has a synthetic user play one of her personas and attempt a task with `manni test tasks`. Proposal 0085 added the domain, and proposal 0104 added `tasks`. It runs Doc Detective and Claude Code, so it is not a fold-in and brought no strategy of its own. Its content set is after `tracevals/`.

The `strategy/` section is the thirteenth, and the twelfth domain. It serves Sara (S17), who holds the pages to the audiences, personas and journeys she keeps as records. It serves her again in S18, when she measures those records against reader traffic. In S20, she rests each record on evidence that still holds. In S21, other docsets borrow her records from a checkout beside theirs. It also serves Theo (T1), who fixes the check that names his page. Proposal 0102 added the domain. Its records are this folder's `audiences/`, `personas/` and `journeys/`. Its content set is last, after `test/`.

The `start-here/` section comes first in the sidebar, ahead of every domain. It replaces the universal on-ramp router this file once planned for Get started. It serves Maya (M35), who sets up manni in the order its domains depend on each other. Its content set is below, before the `meta/` content set.

The `vector/` section is the fourteenth, and the thirteenth domain. Proposal 0128 split it out of `graph/`, so a semantic index no longer starts with learning the graph's artifact chain. It serves Devin (D13), who builds, gates and publishes the index on its own. It also serves Maya, who finds a page by meaning (M18) and grounds a site's Ask AI in rows that carry vectors (M29). Two verbs, so an overview and a reference shelf. Its content set is after `strategy/`.

---

## Navigation tree

```
Home — "What do you want to do?" router + 30-second proof
│
├─ Get started                     (meta's first validation)
│
├─ Set up validation  (Maya)
│
├─ Run it in CI       (Devin)
│
├─ Define & evolve schemas (Sara)
│
├─ Fix a failing check (Theo)      (highest-traffic; cross-cutting)
│
├─ Integrate another tool (Sara)
│
└─ Reference (lookup shelf)        → Built-in schemas (registry) · CLI ·
                                      query · Config · Schema resolution ·
                                      Formats · Output & exit codes · API ·
                                      Action · one page per built-in schema ·
                                      the manni vocabularies · grouped overviews
```

The journeys a group serves are the ones its pages name in `journeys:`. `manni strategy list` prints every journey under its persona.

### Directory mapping (Starlight content paths)

| Nav section | Directory |
|---|---|
| Get started | `get-started/` |
| Set up validation | `set-up/` |
| Run it in CI | `ci/` |
| Define & evolve schemas | `schemas/` |
| Fix a failing check | `fix/` |
| Integrate another tool | `integrate/` |
| Reference | `reference/` |

The tree above is the `meta` group. The nav gains a `cite` group beside it, a sibling with the same shape. Its entries are Overview, Get started, Set up, Run it in CI, Fix a failing check, and Reference. Each is autogenerated from the matching directory under `cite/`. There is no schemas track, because the vocabulary a citation is written in is meta's (`manni:citations`, proposal 0044). It lives on meta's proposals hub until it registers.

---

## Content set

★ = launch priority (Phase 1). Pages without a ★ are Phase 2 or Phase 3. Every page names the audiences, personas and journeys it serves in its own `audiences:`, `personas:` and `journeys:` fields. `manni strategy get <id>` lists the pages that serve a journey, and `manni strategy check` holds those fields to the records.

### `start-here/` (a trunk, four tracks and a join)

The family's on-ramp, under `docs/src/content/docs/start-here/`, and the first sidebar group. It replaces the universal router planned for Get started below. The domains depend on each other in a few chains, not one line. So the section is a map of those chains rather than a list.

```text
              ┌─ Structure:       lint → docevals ─────────┐
              ├─ Provenance:      cite → key ──────────────┤
trunk:        │                                            │   join:
install → meta┼─ Vocabulary:      term → strategy → graph ─┼─→ check in CI → agent
              └─ Published site:  site → a11y → test ──────┘
```

Everyone walks the trunk. Each track starts from the trunk's end state and needs no other track, so a reader takes them in any order. Every track ends at the join. The sidebar holds the overview, the two trunk pages, one collapsed subgroup per track, then the two join pages. Every page serves M35. Each opens with why, gives its commands, ends with `manni status` output, then links to the next page in its track and to the other tracks. Every transcript is captured from the built binary over a copy of `examples/start-here/`, a four-page docset committed at the trunk's end state. Each page carries Doc Detective steps that copy that sample into `.doc-detective/start-here/<page>/` as a Git repository and run the page's commands there. The a11y and agent pages run only `manni status`, because `site preview` serves until it is stopped and the plugin needs Claude Code. Each per-tool Get started page names its place on the map in one line.

| Page | ★ | Notes |
|---|---|---|
| Start here (`start-here/index.mdx`) | ★ | The map, the trunk and track tables, why each edge runs the way it does, and how to copy the sample. |
| Install and declare a collection (`start-here/install.mdx`) | ★ | `npm install --save-dev`, `collections:` with `externalMetadata`, and the first `status`. |
| Hold every page to a schema (`start-here/metadata.mdx`) | ★ | A page schema and `meta.overrides`, a pass and a failing page. The trunk's end. |
| Hold pages to templates (`start-here/structure/templates.mdx`) | ★ | An empty `lint:` section, the missing *Use cases* finding, and the fix. |
| Grade what a template's pages must say (`start-here/structure/evals.mdx`) | ★ | A local template extending the built-in how-to with a `tool:regex` eval (proposal 0129), graded with `--deterministic-only`. |
| Pin claims to source (`start-here/provenance/citations.mdx`) | ★ | `cite add --marker`, `cite check` holding, then failing after the source changes. |
| Encrypt the fields you pin (`start-here/provenance/key.mdx`) | ★ | `key set` and its warning, `cite add --encrypt`, the encrypted sidecar. |
| Name your terms once (`start-here/vocabulary/terms.mdx`) | ★ | One `type: term` page in a glossary collection, `unused-term`, then `concepts:`. |
| Say who each page serves (`start-here/vocabulary/strategy.mdx`) | ★ | Three records in a strategy collection, `unserved-journey`, the page fields and sidecar. |
| Build the graph from all of it (`start-here/vocabulary/graph.mdx`) | ★ | `graph init`, `build` and `check` over the guides, the term and the records. |
| Build and preview the site (`start-here/site/build.mdx`) | ★ | `site.commands` for the sample's stand-in framework, the collection `url:`, `site build`. |
| Check the built site's accessibility (`start-here/site/a11y.mdx`) | ★ | `site preview` in one terminal and `a11y check` in another. Captured by hand. |
| Test the procedures (`start-here/site/test.mdx`) | ★ | An inline Doc Detective test in the sample page, `test procedures` passing and failing. |
| Gate everything with one command (`start-here/ci.mdx`) | ★ | `manni check` on the trunk and after a track, the exit codes, the Action step. |
| Let an agent keep it green (`start-here/agent.mdx`) | ★ | The plugin's two install commands, `tracevals.runtime`, and the status row it adds. |

### Get started (on-ramp)

| Page | ★ | Notes |
|---|---|---|
| Landing / router page | ★ | Value prop, who it's for, 30-second quickstart. Links to each persona track. Serves every journey. The family-wide router is now `start-here/` above. |
| Install & first validation | ★ | `npx @hawkeyexl/manni meta validate <file>`, read pass/fail output, Node 24+ requirement. |

### Set up validation (Maya)

| Page | ★ | Notes |
|---|---|---|
| Stand up validation for your repo | ★ | Anchor guide threading install → config → schema → CI. |
| Create your `manni.config.yaml` | ★ | The file's two halves, with types and defaults. First the top-level `collections:` list (name, paths, exclude, url, externalMetadata). Then the `meta:` keys (schemas, overrides by `collection:` or `files:`), and discovery. Carries why `collections:` is nobody's tool key, the moved-key refusals for `meta.paths` / `meta.exclude`, and `--collection`. Also the 1.0 change that a collection's `exclude` decides membership rather than filtering a typed path. Source of truth: `src/shared/collections.ts`, `src/shared/config-file.ts`, `src/meta/core/config.ts`. |
| Apply different schemas to different folders | ★ | Overrides, glob precedence, multi-schema per file. |
| Roll out a new required field without breaking the build |  | Tool-supported ratchet (0001): the field goes `required` immediately and `--write-baseline` records the backlog. Rewritten from the four-stage manual rollout, whose hand-maintained `overrides:` glob list the baseline replaces. Now also carries the DDL one-statement ratchet (0024) for fields whose backfill value is uniform. |
| Retrofit manni meta into an existing docs repo |  | Start lenient, tighten over time. Cross-cutting guide. Step 6 ratchets via the baseline, in step with the M2 page. Step 7 carries the M4 `fill` journey and hands off to the egress page below. There is deliberately no separate `fill` journey page, because splitting step 7 out would duplicate working content. |
| Keep metadata outside the document |  | External metadata (0037, 0038, 0039, renamed and rehoused by 0041). Frontmatter values kept outside the document in a manifest and merged at run time, declared as `externalMetadata` on the collection whose members it attaches to. Three uses presented as peers, each with a worked path. A lean docset with the manifest beside the config, so pages carry less and readers and agents see less. Private values for public pages, with the manifest in a private repository (public as a submodule of private, two workflows). A manifest fetched by URL from another repository, public or with `tokenEnv`. What a collision, an orphan entry and a refused write look like, and what a key owned by two of a file's collections costs. The contract stays in the configuration reference's External metadata section. Source of truth: `src/meta/core/external-metadata.ts`, `src/shared/collections.ts`. |
| Stamp stewardship fields from evidence |  | Derived metadata (0040). The managed stewardship fields (`created`, `last-updated`, `authors`, `owner`, `reviewed-by`, `last-reviewed`), stamped by `manni meta derive` from git history, CODEOWNERS and the GitHub or GitLab review history through `gh` or `glab`. A stale stamp is reported by `validate` as `derived:stale`. The tired updater and the three stewardship questions, which the tool answers from evidence and which it can only require. Config, the local run, and the pull request with `fetch-depth: 0`. The after-approval workflow that stamps `reviewed-by` and `last-reviewed`, the `--write-baseline` rollout, and the finding's message as the prompt when the updater is an agent. The `command` source (0042), where `derive.commands` names an argv per field, so `verified-against` is checked against the product's own version file. The per-file `{path}` form, and the trust line the config sits on. Resolved reads (0043), where `get` derives by default and prints the resolved value with its origin, `--no-derived` reads the document alone, and `query`'s `resolved` view carries `_origin` per field. The "See what a page resolves to" section answers "does this page have an owner from any source" without a join. The contract stays in the configuration reference's Derive section, and the `resolved` columns in the query reference. Source of truth: `src/meta/core/derive/`, `src/meta/core/config.ts`. |
| See which lines a machine wrote |  | Provenance pins (0046). `provenance` as a managed field, stamped by `manni meta derive` from `git blame` and commit evidence. The evidence is a stamp in the commit that wrote a line, a `Generated-by:` trailer, or a `Co-authored-by:` trailer `derive.machines` names. `MANNI_GENERATED_BY` and `--generated-by` attribute an agent's uncommitted lines, and a `<path>:L1-L2` range attributes named lines by hand. The `manni-meta-derive` pre-commit hook, and the commit it stops once. `validate` reports a changed, stale or unset range at the prose line, and one `derive` clears it. A moved range is not a finding. The record kept in an external-metadata manifest, and why HTML, XML and DITA need one. `fill` writing `meta-provenance` for the fields it fills, and the delete-on-review loop. The contract stays in the configuration reference's Derive section. Source of truth: `src/meta/core/derive/provenance.ts`, `src/meta/core/derive/git.ts`, `src/meta/commands/derive.ts`, `src/meta/commands/fill.ts`. |
| Pin a fact to the sentence it is about (`meta/set-up/inline-statements.mdx`) |  | Inline metadata statements (0099). A `meta` statement in the page's own comment syntax, per format, carrying one JSON object for the block below it. The anchor rule shared with cite markers, and element anchoring in XML and DITA with the `<data>` carrier. The pin, `statement-changed` drift, and `manni meta derive` pinning. A heading statement describing its section, with `graph` allowed there only. Which fields a statement may carry, and why an `external` one may not. When to use a statement, a cite marker or a manifest. Every statement finding's guide. Source of truth: `src/shared/statements.ts`, `src/meta/core/statements.ts`. |
| Run `fill` under a data-egress policy |  | The security-review answers for the step 7 `fill` pass. It covers what each inference call transmits. That is the path as matched, the whole metadata block, and the whole file including front matter. It is also each candidate's lifted subschema with its `description`, and every `$defs`/`definitions` block, referenced or not. It covers what the pre-gating cache retains, and the `--local` / `--offline` / `--max-turns` bounds. Consequences and decisions only, because the flag surface stays in the drift-checked CLI reference. Source of truth: `src/meta/commands/fill-prompt.ts`, `src/meta/commands/fill.ts`. |

### Run it in CI (Devin)

| Page | ★ | Notes |
|---|---|---|
| Add manni meta to CI with the GitHub Actions recipe | ★ | From `examples/`. |
| CI recipes: GitLab CI, Jenkins, pre-commit | ★ | Fills current GitHub-only gap. |
| Exit codes & PR annotations contract | ★ | 0/1/2 semantics, `--format github` annotation output. |
| Govern a shared schema across repos |  | Vendoring (`schemas vendor`, integrity pins), and the URL form with its tradeoff: remote `$schema`, 10 s timeout, caching, versioning. |
| Consume results programmatically |  | `--format json`, `get` command, TypeScript API. |
| Gate on rules that span files |  | `manni meta query` and the one-row-per-file table it builds. Covers joins as `--check` CI gates, such as dangling refs and duplicate slugs. Covers `-f json` and the `--db` export. Names apply-by-default writes (`--dry-run` previews, `--check` never mutates) without manualing them. Doc-detective steps run the real gates over `test/fixtures/query/`. Source of truth: `src/meta/commands/query.ts`, drift-checked via the CLI reference. |

### Define & evolve schemas (Sara)

| Page | ★ | Notes |
|---|---|---|
| Author a schema for your metadata standard | ★ | Required/recommended, `uri`/`date-time` formats; uses `extra.schema.json` fixture. Ends with naming a house schema by `$id` through `meta.register`, and pairing it with a strict version that `strict: true` stacks (proposal 0070), over `test/fixtures/register/`. |
| How schema resolution works & how to wire it | ★ | The 5-level precedence chain; `$schema` in a file; ref kinds (builtin/file/url). |
| Versioning & dialects |  | 2020-12 through draft-04, and how to evolve without breaking CI. Includes the DDL section (0024). ALTER edits the resolved schema and migrates the corpus in one statement. It edits in place for a file schema and forks for a built-in, with versioning left as the deliberate move. |
| Require a field and keep its value private (`meta/schemas/encrypted-fields.mdx`) |  | Mark a property `x-manni-encrypt`, then follow the value. What `validate` does with a plain value, with a decryptable one, and with one that will not decrypt. What `fill` and `query` write, what a reviewer sees, and what a manifest-supplied value does. Ends with what rotation means for the schema. Promoted out of `meta/schemas/index.mdx`, whose encrypted-value section is now a short pointer here. Source of truth: `src/meta/core/encrypted.ts`, `src/shared/encryption.ts`, `src/shared/encryption-key.ts`. |
| Keep maintainer metadata out of delivered pages (`meta/schemas/field-location.mdx`) |  | Mark a property `x-manni-location` (`page` or `external`), then follow the value (proposal 0047). Covers the two `validate` warnings in every reporter, and `manni meta relocate` in both directions with what it writes to `collections:`. Then what `derive`, `fill` and `query` do with an owned or an external-preferring key, and the terminal offers against the CI warnings. Ends with the page test for choosing marks and the manni vocabularies' marks, checked against each `src/meta/schemas/<family>/1.0.0.json`. Source of truth: `src/meta/core/location.ts`, `src/meta/core/relocation.ts`, `src/meta/commands/relocate.ts`, `src/meta/commands/validate-offer.ts`. |
| Built-in OKF schema, explained (`meta/reference/schemas/google-okf.mdx`) |  | `google:okf:0.1`: fields, dialect, spec link. |
| Built-in taxonomy schemas (`meta/reference/taxonomy-schemas.mdx`, overview) |  | The overview over `schemas/diataxis.mdx`, `schemas/tgdp-templates.mdx` and `schemas/passo-uno-seven-action.mdx`. `diataxis:diataxis:1.0`, `tgdp:templates:1.0`, and `passo-uno:seven-action:1.0`: vocabularies, why `type` vs `action`, which pair competes for `type`, why both `type` schemas require their key and Seven-Action does not, composing with OKF, crosswalk. |
| Built-in Docusaurus schemas (`meta/reference/docusaurus-schemas.mdx`, overview) |  | The overview over `schemas/docusaurus-docs.mdx`, `schemas/docusaurus-blog.mdx` and `schemas/docusaurus-pages.mdx`. `docusaurus:docs:3.10`, `docusaurus:blog:3.10`, `docusaurus:pages:3.10`: the three plugin front matter contracts, field by field. These are platform schemas rather than editorial ones. They require nothing, so they are format checks that compose with any vocabulary. Covers what they deliberately skip (cross-field TOC levels, unknown keys) and the per-directory override config a Docusaurus site needs. |
| Built-in platform schemas (`meta/reference/platform-schemas.mdx`, overview) |  | The overview over `schemas/astro-starlight.mdx`, `schemas/antora-page.mdx`, `schemas/sphinx-docinfo.mdx`, `schemas/myst-frontmatter.mdx`, `schemas/hugo-page.mdx`, `schemas/jekyll-page.mdx`, `schemas/vitepress-page.mdx` and `schemas/mkdocs-material.mdx`. `astro:starlight:0.41`, `antora:page:3.1`, `sphinx:docinfo:9.1`, `myst:frontmatter:1.10`, `hugo:page:0.165`, `jekyll:page:4.4`, `vitepress:page:1.6`, `mkdocs:material:9.7`: the non-Docusaurus toolchain contracts. Carries the rule that a platform schema requires exactly what the generator refuses to build without. That is why Starlight and Antora demand `title` while Sphinx and MyST demand nothing. The four later ones require nothing either, because all four render a page with no front matter at all. That makes them pure shape checks, which catch what the generator accepts and then acts on wrongly. Also the AsciiDoc typing rules (attribute values are strings, bare attributes are `true`) and the pre-1.0 pin caveat for Starlight. |
| Built-in metadata vocabularies (`meta/reference/metadata-vocabularies.mdx`, overview) |  | The overview over `schemas/ogp-article.mdx`, `schemas/dcmi-elements.mdx`, `schemas/microsoft-learn.mdx` and `schemas/x-cards.mdx`. `ogp:article:1.0`, `dcmi:elements:1.1`, `microsoft:learn:1.0`, `x:cards:1.0`: how a page describes itself to something outside the docs site. Open Graph is the only built-in checking something no build tool checks. X Cards is its companion on the same `<meta>` channel, and only `twitter:card` is required, because every other tag falls back to Open Graph. Covers the two `format` traps: `og:locale` uses underscores, and `ms.date` is MM/DD/YYYY rather than ISO. Also carries the standing rule on not enumerating a vocabulary whose published list is not authoritative. |
| Element metadata in XML and HTML |  | The rule that the containing element is the namespace (`article.byline`, `prolog.author`, `head.title`). What each format lifts by convention, and what it declines. The `elements:` config path syntax (slash-separated, `@attr`), and the update-vs-create write boundary. The page the rule lives on; the DITA page links to it. |
| Built-in Agent Skills schemas (`meta/reference/agent-skills-schemas.mdx`, overview) |  | The overview over `schemas/agentskills-skill.mdx` and `schemas/anthropic-claude-skill.mdx`. `agentskills:skill:1.0` and `anthropic:claude-skill:2.1`: the two `SKILL.md` front matter contracts. Carries the one place manni meta closes `additionalProperties`, and why. The packaging and upload path hard-errors on a key outside the standard's six. A permissive schema would therefore pass a file that cannot ship. Also the Claude Code extension set. It covers the three enumerated fields, and why `model` is not one of them. It covers the boolean-spelling trap in YAML 1.2 as well. |
| Built-in Claude Code subagent schema (`meta/reference/schemas/anthropic-claude-subagent.mdx`) |  | `anthropic:claude-subagent:2.1`: the agent definition contract under `.claude/agents/`. Carries why this one requires `name` and `description` when the `SKILL.md` schema requires nothing. An agent file missing either does not load, and the `name` case is silent. Also the four fields that look like skill fields and are not. Those are `tools`/`disallowedTools` vs `allowed-tools`/`disallowed-tools`, and `background`, which takes two spellings here and six there. Then the five enumerated sets, and the two places the shipped loader is broader than the published docs (`isolation: remote`, `permissionMode: manual`). |
| Built-in DITA schema (`meta/reference/schemas/oasis-dita-metadata.mdx`) |  | `oasis:dita-metadata:1.3` and the ten prolog keys. Why a map spells five of them `topicmeta.*`, and why both metadata channels are validated. What `fill` creates, why `<vrm>` is keyed for itself, and what checks the written output. |
| The manni vocabularies (`meta/reference/schemas/manni-vocabularies.mdx`) |  | The family overview for the twelve `manni:<family>:1.0.0` built-ins: core, stewardship, audience, lifecycle, structure, terminology, ai-context, evals, artifact-evals, graph, citations and content-strategy. What question each answers, how they stack, and the `manni:<family>-strict:1.0.0` overlay beside each one. `core` carries no `locale` field. |
| One vocabulary (`meta/reference/schemas/manni-<family>.mdx`) |  | One page per family, each field with its type, its `x-manni-location` mark and what it answers. The page ends with a `#strict-overlay` section on what the strict overlay narrows. |
| One built-in schema (`meta/reference/schemas/<slug>.mdx`) |  | One page per non-manni built-in, named vendor-then-name: `google-okf`, `diataxis`, `passo-uno-seven-action`, `tgdp-templates`, `dcmi-elements`, `microsoft-learn`, `ogp-article`, `x-cards`, `agentskills-skill`, `anthropic-claude-skill`, `anthropic-claude-subagent`, `docusaurus-docs`, `docusaurus-blog`, `docusaurus-pages`, `astro-starlight`, `antora-page`, `sphinx-docinfo`, `myst-frontmatter`, `hugo-page`, `jekyll-page`, `vitepress-page`, `mkdocs-material` and `oasis-dita-metadata`. Every field, what it requires, and how to turn it on. The grouped overviews above link into these. |

### Fix a failing check (Theo)

| Page | ★ | Notes |
|---|---|---|
| Read & fix a validation failure | ★ | Error → field → line → fix → re-run. Common failures: missing `type`, bad `date-time`, schema not found, parse error. Uses `missing-type.md` and `bad-timestamp.md` fixtures. Includes the `fill` shortcut for missing fields. |
| FAQ |  | "No frontmatter?", "Which schema fired?", "Validate one field?", etc. Cross-cutting. |

### Integrate another tool (Sara)

| Page | ★ | Notes |
|---|---|---|
| Write manni metadata from another tool (`meta/integrate/write-metadata-from-a-tool.mdx`) |  | The rules a tool author follows to write metadata the family reads (proposal 0098). Read the vocabulary first, write where the field lives, and attribute a measured fact in its companion field. Never write a derived or managed field. Write dates as UTC days or RFC 3339 with a timezone, on success only, and without churn. Validate after writing, and leave a pin's hashes alone. A fact about one block goes in a pinned `meta` statement (0099, rule 11). Doc Detective's write-back to a statement is the worked example. Linked from the stewardship and citations vocabulary pages. Source of truth: `src/meta/schemas/stewardship/1.2.0.json`, `src/meta/schemas/citations/1.1.0.json`. |

### Reference (lookup shelf that supports all journeys)

| Page | ★ | Notes |
|---|---|---|
| Built-in schemas (registry, `meta/reference/schemas/index.mdx`) | ★ | The hub for everything manni meta ships. One table of all forty-five ids, with what each constrains, what it requires, and which eleven are on by default. Then the editorial-vs-platform distinction, and the three ways to turn one on. Each id links to its own page under `meta/reference/schemas/`, and the grouped overviews and the manni vocabularies overview sit beside them. Source of truth: `src/meta/core/schema-registry.ts`, `src/meta/core/resolve-schema.ts`. |
| CLI reference | ★ | `validate`/`get`/`query`/`fill`/`schemas`; every flag. The `query` section is the flag surface only. The command's contract lives on its own page below, so the two cannot drift. Source of truth: `src/meta/cli.ts`, guarded by `npm run docs:check-cli`. Serves every journey. |
| `query` command reference |  | The lookup page for the largest module in the repo. Covers the `docs` table (system and data columns, value encoding, `lineFor`/`explicit_null`), and each declared collection as a read-only view, which may overlap another. Covers the vocabulary split, where DML edits the files and DDL edits the schema. Covers the DDL type bridge (formats as column types, `CHECK IN` as `enum`), which schema an `ALTER` edits, and every refusal it raises. Then `-s` as the DDL target, write-by-default with `--dry-run` as the preview, and rows as findings. Then bound parameters, the six output formats, the `--db` export, and the exit-code contract. Doc-detective steps run the whole surface over `test/fixtures/query/`, `collections/`, and `ddl-bridge/`. Source of truth: `src/meta/commands/query.ts`, `src/meta/core/{projection,collections,checks}.ts`, `src/meta/reporters/query.ts`. |
| Configuration reference | ★ | Full `manni.config.yaml` keys, types, defaults, CLI-merge precedence. The family keys every tool reads live here too: `collections:`, `encryptionKey:` and `providers:`, with provider precedence and `--local`. Source of truth: `src/meta/core/config.ts`, `src/shared/config-file.ts`, `src/shared/providers.ts`. |
| Schema resolution reference | ★ | Precedence chain + ref kinds + dialects. Source of truth: `src/meta/core/resolve-schema.ts`, `src/meta/core/schema-registry.ts`, `src/meta/core/validator.ts`. |
| Supported formats reference | ★ | Extractor/extension/metadata-model table: Markdown, MDX, AsciiDoc, RST, XML, HTML. Source of truth: `src/meta/extractors/`. Serves every journey. |
| Output formats & exit codes | ★ | `pretty`/`json`/`github` shapes; `NO_COLOR`/TTY behavior. Also carries the `## Severity across the family` section, the one shared concept with no other home. That covers the three levels, which tool emits which, how each renders per format, and how a domain maps its own scale onto them. The a11y and cite configuration pages link here rather than restating it. Source of truth: `src/meta/reporters/index.ts`, `src/shared/severity.ts`. |
| TypeScript API reference |  | Every symbol the programmatic entry point publishes, with a purpose per export. That covers command cores, schema resolution, config, cache, reporters, extractors, and result types. Drift-checked against the built `dist/index.d.ts` by `npm run docs:check-api`, so a new export cannot ship undocumented. Source of truth: `src/index.ts`. |
| Glossary |  | One `type: term` page per term under `meta/reference/glossary/`, which `manni term` reads. The meta terms, then the graph terms. Serves every journey. |

### `cite/` (citations and drift)

The second tool's content set, under `docs/src/content/docs/cite/`. Same persona tracks, with the journeys named in each page's `journeys:` field. The same rule holds that journey pages link into the reference shelf rather than restating flag tables. Every page names `manni cite` freely; these are the domain's own pages.

| Page | ★ | Notes |
|---|---|---|
| Overview (`cite/index.mdx`) | ★ | `template: splash`, mirroring `meta/index.mdx`. What a citation is in two sentences, the three commands, and a 30-second proof from real `add` and `check` output. Then links to the journey pages and the reference pages. Serves every journey. |
| Get started (`cite/get-started/index.mdx`) | ★ | Same package as meta. `add` a claim with `add <page>[:L\|:L1-L2] <src>`, read what it wrote, then `check`. Move the source, `update`, change the source, `--show-diff`, `update --accept`. Then `--marker`, which writes one comment above the lines and pins the text it anchors, and `--quote` for a fenced block. Every transcript is real output. |
| Set up (`cite/set-up/index.mdx`) | ★ | The section index. The single-repository path end to end, from where `root` points to what `collections:` selects. Then the first `add`, the first `check`, and links to the two set-up pages beside it. Source of truth: `src/cite/core/config.ts`, `src/shared/collections.ts`. |
| Citations in a sidecar (`cite/set-up/citations-in-a-sidecar.mdx`) | ★ | A manifest owning `citations` on a collection, declared as `externalMetadata` with `keys: [citations]`. Move one page's entries into it, and the page comes out clean. A finding about an entry then names the manifest line, while a finding about the sentence still names the page. Covers the refusals, which are a URL manifest, a page in two collections, and `add` from stdin. Source of truth: `src/cite/core/sidecar.ts`, `src/cite/core/manifest.ts`, `src/meta/core/external-metadata.ts`. |
| Require citations (`cite/set-up/require-citations.mdx`) | ★ | Compose the built-in `manni:citations:1.0.0` into the house schema, as a set member or through `$ref`. `manni:citations-strict:1.0.0` is an optional third member. An entry's shape is then validated wherever it lives. Require `citations` on a class of pages through the same override any other rule uses. Choose per-rule severities, such as `claim-changed` as a warning or an error. Ends with the sidecar-or-frontmatter policy for the repository. Source of truth: `src/meta/schemas/citations/1.0.0.json`, `src/meta/schemas/citations-strict/1.0.0.json`, `src/cite/core/severity.ts`. |
| Public docs, private code (`cite/set-up/public-docs-private-code.mdx`) | ★ | The two-repo layout from 0044 and 0045. A public docs config with no key, and public CI with `--no-check-sources`. Private CI runs from the docs checkout with `--root ../code` and `MANNI_ENCRYPTION_KEY` from a secret. What an encrypted source is and is not, and that ids and claims leak by name. That a committed key is readable by anyone who can read the repository. Rotation with `manni key rotate`, the three `source-missing` causes, and that no reporter prints a decrypted path unless `--reveal`. |
| Cite from Confluence, Notion and Word (`cite/set-up/confluence-and-word.mdx`) | ★ | Connect a Confluence site, a Notion workspace or a folder of Word files, and pin their sentences. Then gate the code's pull requests with `--offline`, which needs no token (M36). A nightly job with the token catches an edit to the page. Any other format or system is read through a command, shown with Pandoc on an `.odt` file. The same page can be the source of a claim in the docs. Links to the text rule in the citations reference. Source of truth: `src/cite/readers/`, `src/cite/core/systems.ts`. |
| Run it in CI (`cite/ci/index.mdx`) | ★ | `-f github`/`sarif`/`junit`, the 0/1/2 contract, warnings never fail, `--baseline`/`--write-baseline` and `.manni-cite-baseline.json`, why `fetch-depth: 0`, the report-only PR job plus a scheduled sweep, a GitHub Actions job using `npx @hawkeyexl/manni cite check`. |
| Measure how long pins stood stale (`cite/ci/stale-windows.mdx`) | ★ | From one page to a scheduled job and the number. What a stale window is, and that a moved pin opens none. One page's report for a reader's bug, with Maya as the reader. Then a weekly job with `fetch-depth: 0` and `cite history -f json`, read for `summary.staleSeconds` and `summary.releases`. Why a baselined pin still counts, why it never exits `1`, and `--newer-than` for a long history. Source of truth: `src/cite/commands/history.ts`, `src/cite/core/timeline.ts`. |
| Fix a failing check (`cite/fix/index.mdx`) | ★ | Rule by rule, grouped by end. The source end is `source-moved`, `source-moved-ambiguous`, `source-changed`, `source-never-true` and `source-missing`. The claim end is `claim-moved`, `claim-moved-ambiguous` and `claim-changed`. The anchor and entry rules are `marker-orphan`, `marker-invalid`, `marker-repeated`, `anchor-invalid`, `entry-invalid` and `quote-drift`. What each means, what to do, which `update` flag fixes it. Also the two statuses that are not rules, `current` and `skipped`. Real output lines from `test/fixtures/cite/`. |
| CLI reference (`cite/reference/cli.mdx`) | ★ | `check`/`add`/`update`/`remove`/`history`; every flag. Guarded by `npm run docs:check-cli`, and carries one real citation of `src/cite/cli.ts` so the page dogfoods the tool. Source of truth: `src/cite/cli.ts`. Serves every journey. |
| Configuration reference (`cite/reference/configuration.mdx`) | ★ | The `cite:` keys of `manni.config.yaml`, with types, defaults, and which flag each mirrors. The refusal of `salt:`, which points to the family encryption key on the `key/` pages. Source of truth: `src/cite/core/config.ts`. |
| Citations reference (`cite/reference/citations.mdx`) | ★ | The entry shape, which is two blocks with one shape each. `claim` carries `lines`, counted from the first line after the frontmatter, and `integrity`. `source` carries `file`, `lines`, `integrity` and `commit-sha`. Then the file grammar and encrypted sources, whose pin is `hmac-sha256-` rather than `sha256-`. Then the hashing rule, the marker forms per format, the anchoring rule, quotes, and the sidecar an external-metadata manifest provides. Source of truth: `src/meta/schemas/citations/1.0.0.json` and `src/cite/core/statements.ts`. |

### `key/` (the family encryption key)

The third domain's content set, under `docs/src/content/docs/key/`. `key` is not a document tool. It manages a family resource, the one encryption key every tool encrypts values with (proposal 0045). Its pages serve the journeys that need the key rather than a persona track of its own. Sara's S4 requires a field on every page whose value must never appear in plain text. Devin's D5 needs private source paths in public docs, and his D6 rotates the key without breaking CI. The nav gains a `key` group after `cite`, with an Overview link and Set up, Run it in CI, and Reference groups autogenerated from the matching directories. The `x-manni-encrypt` contract stays on meta's schema resolution page, and the `encryptionKey:` contract on meta's configuration page; these pages link to both.

| Page | ★ | Notes |
|---|---|---|
| Overview (`key/index.mdx`) | ★ | `template: splash`, mirroring `a11y/index.mdx`. What the key is for, told through S4 (`x-manni-encrypt` on `owner`) and D5 (encrypted source paths). The two verbs, and a 30-second proof: `key set`, a page holding `owner: ~AQx7…`, `meta validate` passing, `key rotate`. Where the key lives (top-level `encryptionKey:`, `MANNI_ENCRYPTION_KEY` wins), the committed-key warning and the environment-variable layout for a shared repository, and the write prompt. |
| Set up (`key/set-up/index.mdx`) | ★ | Put the key where every tool finds it. `encryptionKey:` against `MANNI_ENCRYPTION_KEY`, and why a shared repository wants the environment. Then the git-ignore warning, who on the team needs the key, and what breaks without it. Source of truth: `src/shared/encryption-key.ts`, `src/key/commands/set.ts`, `src/key/core/config.ts`. |
| Run it in CI (`key/ci/index.mdx`) | ★ | The rotation runbook, written as numbered steps with the exact commands and what each prints. Generate, rotate over the whole family, update the CI secret, and re-record the citation baseline. Then verify under the new key, and resume an interrupted rotation. Source of truth: `src/key/commands/rotate.ts`, `src/shared/encryption.ts`, `src/cite/core/reencrypt.ts`, `src/meta/core/reencrypt.ts`. |
| CLI reference (`key/reference/cli.mdx`) | ★ | `set`/`rotate`; every argument and flag, and the exit codes. How rotation finds values: by ciphertext, every value or none, resumable, the narrowed-run and environment rules, and the citation baseline. Then every refusal, and the ladder from minimal to maximal. Guarded by `npm run docs:check-cli`. Source of truth: `src/key/cli.ts`. |

### `site/` (running the docs site)

The tenth domain's content set, under `docs/src/content/docs/site/`. `site` is not a document tool. It runs the site every other domain checks, through the framework's own commands (proposal 0082). The nav gains a `site` group after `meta`, with an Overview link, the annotate journey, and a Reference group autogenerated from `site/reference/`. The a11y pages that used to type a serve line now run `manni site preview` and link here.

| Page | ★ | Notes |
|---|---|---|
| Overview (`site/index.mdx`) | ★ | What each verb does, how the site and its framework are found, and why the port comes from the collection `url:`. A 30-second proof in this repository: `manni site preview`, then `manni a11y check` with no flags. Source of truth: `src/site/core/detect.ts`, `src/site/commands/`. |
| Show readers what is proven (`site/annotate/index.mdx`) |  | `manni site annotate` (proposal 0095). The chunk artifact and a built site as prerequisites, then the rehype line that stamps each block's lines. Then one run on this site, with its counts, and `site.annotate.after-build`. The attributes and the island as a reference table, CSS and script recipes for showing marks, and the join quality per framework. Ends with a marks-and-popovers rendering labelled "Prototype", `docs/src/components/ProvenancePrototype.astro`, which is site code and not a package export. Source of truth: `src/site/commands/annotate.ts`, `src/site/core/annotate.ts`, `src/site/rehype.ts`. |
| CLI reference (`site/reference/cli.mdx`) | ★ | `start`/`build`/`preview`/`annotate`; every argument and flag. The framework table with markers, commands and default ports. The `site:` config keys, including `site.out` and `site.annotate.after-build`. The built-in server, annotate's join, output and routes, and every message with its exit code. Guarded by `npm run docs:check-cli`. Source of truth: `src/site/cli.ts`, `src/site/core/config.ts`, `src/site/core/detect.ts`. |

### `a11y/` (accessibility)

The fourth domain's content set, under `docs/src/content/docs/a11y/`. It has the same intent-based tree as `meta/` and `cite/`, with three journey pages and a reference shelf of one. The nav gains an `a11y` group after `key`, with an Overview link and Get started, Run it in CI, Fix a failing check, and Reference groups. No page here carries Doc Detective steps, because a crawl needs a browser and a served site, and the docs-as-tests job provides neither. Each page says so, rather than leaving a reader to wonder why its examples are untested. Sample output is captured from a real run instead, which is the only guard against the drift the citation examples once suffered.

| Page | ★ | Notes |
|---|---|---|
| Overview (`a11y/index.mdx`) | ★ | `template: splash`, mirroring `meta/index.mdx`. What the tool checks, the crawl model, the score, and a card grid into the three journey pages. Trimmed to an overview by this change, so the quick start, the CI recipes and the fixing section now live on the pages below. Every heading other pages link to survives, or its inbound links move with it, because `docs:check-links` resolves anchors. Serves every journey. |
| Get started (`a11y/get-started/index.mdx`) | ★ | Install a browser once, then run the first crawl against a local build. Read the score and the first findings, fix one, and re-run. Source of truth: `src/a11y/commands/check.ts`, `src/a11y/core/analyzer.ts`, `src/a11y/core/crawl.ts`. |
| Run it in CI (`a11y/ci/index.mdx`) | ★ | The two shapes. A scheduled run against the live site, and a pull-request run that builds, serves, waits and crawls. Then annotations, the 0/1/2 exit codes, and what to do about a slow crawl. Source of truth: `src/a11y/reporters/github.ts`, `src/a11y/core/config.ts`. |
| Fix a failing check (`a11y/fix/index.mdx`) | ★ | One violation end to end. The rule id, the selector, the failure summary, the help URL, the fix, and the re-run. Says plainly why there is no `--fix`, and what axe cannot decide from a rendered page. Source of truth: `src/a11y/reporters/pretty.ts`, `src/a11y/core/analyzer.ts`. |
| CLI reference (`a11y/reference/cli.mdx`) | ★ | `check`; every argument and flag, with the crawl model, the seeds, the score, the output formats and the exit codes. Also carries the `a11y:` config keys. Guarded by `npm run docs:check-cli`. Source of truth: `src/a11y/cli.ts`, `src/a11y/core/config.ts`. Serves every journey. |

### `term/` (terminology)

The fifth domain's content set, under `docs/src/content/docs/term/`. It has the same intent-based tree as `cite/`, and each page's `journeys:` field names the journeys it serves. The nav gains a `term` group after `key`. It holds an Overview link, then Get started, Set up, Run it in CI, Fix a failing check and Reference, each autogenerated from its directory. The vocabulary is the built-in `manni:terminology:1.1.0`, documented on meta's reference shelf (`meta/reference/schemas/manni-terminology.mdx`). The `tools.vale.config` family key is documented on meta's configuration reference, beside `collections:` and `encryptionKey:`. No page carries Doc Detective steps. Every sample is captured from the built binary, over `test/fixtures/term/` where a fixture fits, and Vale 3.20.0 for the Vale transcripts.

| Page | ★ | Notes |
|---|---|---|
| Overview (`term/index.mdx`) | ★ | A hero page, mirroring `cite/index.mdx`. What a term is, the two shapes (a page per term, a file of many), and the six verbs. Then a 30-second proof from the `test/fixtures/term/cli/failing` and `clean` runs. Card grid into the journey pages. Serves every journey. |
| Get started (`term/get-started/index.mdx`) | ★ | Two term pages, a collection, `list`, and a guide whose `concepts:` names an alt-label. Then `check` and its `undefined-term`, the fix, and a third term that shows `unused-term` and `asymmetric-hierarchy`. |
| Keep the terms and the docs in step (`term/set-up/index.mdx`) | ★ | `tools.vale.config`, `write -f vale` and its wiring notice, and adding `Terms` to `BasedOnStyles`. A guide run through Vale, and the generated files with the rules that keep them safe to commit. Then `lint` with field-line mapping, a `[*.definition.md]` section, and `write -f vale --check`. |
| Move and hand off a termbase (`term/set-up/move-and-hand-off.mdx`) | ★ | What each construct holds, the DITA element mapping, and DocBook to pages and back. The path deciding the shape, dropped fields, and what each render holds. What a round trip does not keep: a line break inside a paragraph, an id in a list construct, and markup outside the record. Then TBX v2 and v3 and CSV for translation systems. Reading the returned TBX back in each language, what a TBX round trip keeps, and in-place write-back. |
| Run it in CI (`term/ci/index.mdx`) | ★ | The 0/1/2 contract, `check -f github`, `lint -f github`, a GitHub Actions workflow with a Vale install, `write -f vale --check`, and the `--baseline` ramp. |
| Fix a failing check (`term/fix/index.mdx`) | ★ | From one annotation to a green local run, organized by what the reader sees. Decode a `-f github` line, then a table of every rule linking into the rules reference. Then the `check` cases: an `undefined-term` naming an alt-label or a typo, a `dangling-reference`, and a `label-collision` with its `duplicate-id` and the merge-or-rename choice. Then a `broader-cycle`, a `see-not-empty`, a `prose/<Style.Rule>` finding from `lint`, and a failed `write -f vale --check`. Each shows the real failing run, the edit, and the green re-run. Ends with running the job from the repository root, why a path holding no terms exits `2`, and the exit codes. |
| CLI reference (`term/reference/cli.mdx`) | ★ | `list`/`get`/`check`/`lint`/`write`/`formats`; every argument and flag, each output shape, exit codes, and every usage error with its stderr. Guarded by `npm run docs:check-cli`. Serves every journey. |
| Configuration reference (`term/reference/configuration.mdx`) | ★ | The six `term:` keys, the manifest shape, severity overrides, and every refusal. Points at meta's configuration reference for `collections:` and `tools:`. |
| Terminology fields (`term/reference/terminology.mdx`) | ★ | The ten fields with types and SKOS mappings, and `type: term` and `type: term-set`. One term per language, the TBX data categories at three levels, picklists, and pass-through. The kind of label as status, and the `see` redirect. Then how an entry gets its id, and validating a page against the schema. |
| Check rules (`term/reference/rules.mdx`) | ★ | The ten rules with default severity and meaning, one real run breaking each, and what fixes each. |

### `lint/` (document structure)

The eighth domain's content set, under `docs/src/content/docs/lint/`. Four journey pages and a reference shelf of three. Each page's `journeys:` field names the journeys it serves. The nav gains a `lint` group after `key`. It carries an Overview link, then Get started, Set up, Run it in CI, and Fix a failing check. Reference groups are autogenerated from the matching directories. Doc Detective steps run on the get-started and CI pages, over `test/lint/fixtures/`, because a structure check needs nothing but a file.

| Page | ★ | Notes |
|---|---|---|
| Overview (`lint/index.mdx`) | ★ | A hero page with `tableOfContents: false`, mirroring `a11y/index.mdx`. The job-versus-tool distinction and the four verbs, then a 30-second proof from a real failing run. What a template is, the determinism line, one config file shared with meta, and the `doc-structure-lint` pointer. Card grid into the three journey pages and the three reference pages. Serves every journey. |
| Get started (`lint/get-started/index.mdx`) | ★ | `manni lint templates` first, so the doctype vocabulary is visible before anything is linted. Then one how-to missing `See also`, the finding read part by part, the fix, the green re-run. Then `check` versus `structure`, `--explain`, what a skipped page is, and moving the paths into `collections:`. Source of truth: `src/lint/commands/lint.ts`, `src/lint/reporters/index.ts`. |
| Write a template (`lint/set-up/write-a-template.mdx`) | ★ | Sara's journey from one exemplar page to a routed doctype shape. `manni lint templates infer` first. Then the four loosening moves: drop the page title, a heading list or pattern, `min: 0` plus the trailing wildcard, and a `repeat:` group. Then asserting the content the doctype is defined by, through `tables.columns` and a `sequence` of prose then code. Then routing by `types:`, by `overrides:` glob, or by `extends`. Carries the strict-by-default warning up front, the flattened-heading trap, the unchecked-kind warning, and the two matcher facts a template author needs. Source of truth: `schemas/lint/template.json`, `src/lint/core/infer.ts`, `src/lint/core/match.ts`, `examples/lint/*.yaml`, `templates/lint/tgdp/`. |
| Run it in CI (`lint/ci/index.mdx`) | ★ | The 0/1/2 contract and why `1` is defined on severity. `-f github` annotations, the workflow, `--collection`, running beside the metadata gate with `if: always()`. The five formats, SARIF upload with `continue-on-error` / `if: always()`, JUnit to the tests tab. The two ways nothing gets linted, and ramping in without a baseline. Source of truth: `src/lint/reporters/index.ts`, `src/lint/reporters/{sarif,junit}.ts`, `src/shared/run.ts`. |
| Fix a failing check (`lint/fix/index.mdx`) | ★ | The annotation read part by part, then every rule grouped. The groups are the page's shape, what is inside a section, and the three routing/loading rules that are not about prose. Then `--explain` with a rung-by-rung table, and the two things that are not failures. Source of truth: `src/lint/core/{match,rule-id,resolve-template}.ts`, `src/lint/rules/`. |
| CLI reference (`lint/reference/cli.mdx`) | ★ | `check`/`structure`/`templates`/`templates infer`/`tools`, with every flag. Every rule id, grouped three ways. The `kinds` column on `tools`, the five output formats with their envelopes, `--explain` with its alignment block, and the exit codes. Guarded by `npm run docs:check-cli`. Source of truth: `src/lint/cli.ts`. Serves every journey. |
| Configuration reference (`lint/reference/configuration.mdx`) | ★ | Every `lint:` key with type, default and required-ness. Then discovery and rebasing, and the document set coming from `collections:`. Then the five-rung template resolution chain and which `types:` wins, the refused `paths`/`exclude`, and the `doc-structure-lint` migration table. Source of truth: `src/lint/core/config.ts`, `schemas/lint/config.json`, `src/lint/core/resolve-template.ts`. |
| Templates reference (`lint/reference/templates.mdx`) | ★ | The built-in TGDP seven and the doctypes each serves, then template refs and their three kinds. The file, then the grammar. A template is a rule, so every rule key applies to it. The four forms of `heading`, `repeat`, every block key, and the kind matrix each format reports. Then matching in plain words with its cost table and tie-breaks, `$ref` and `extends`, `type` and `$template` on a page, and the keys the loader refuses. Source of truth: `schemas/lint/template.json`, `templates/lint/tgdp/`, `examples/lint/*.yaml`, `src/lint/core/{template-registry,match}.ts`, `src/lint/parsers/`. |

### `docevals/` (evals for documentation pages)

The seventh domain's content set, under `docs/src/content/docs/docevals/`, imported from moose-docevals with the tool. Its tree is wider than the siblings' because its journeys are. The principle is the same, with sections by job and a flat reference shelf the journeys deep-link into. The nav gains a `docevals` group after `cite`, with an Overview link and seven groups autogenerated from the matching directories:

```
Overview — "What are you trying to do?" router + a 60-second proof
│
├─ Get started        (Maya)
├─ Write evals        (Maya · Sara)
├─ Adopt at scale     (Maya)
├─ Run it in CI       (Devin)
├─ Trust the judge    (Sara)
├─ Fix a failing eval (Theo)          (highest traffic; no prerequisites)
└─ Reference          (lookup shelf)
```

Three placements are deliberate. `adopt/` is apart from `get-started/`, because proposing evals for a corpus is a different journey from a first gate. Burying `fill` in a tutorial loses the reader who needed it most. `judge/` is a section rather than reference, because "can I trust a model to gate my build?" blocks adoption for every persona. `fix/` is shallow and top-level, because its reader arrives from an annotation and never sees the rest of the tree.

Two constraints hold across the section. `fix/index.mdx` has no subject dependencies. Pages that present a command carry inline Doc Detective steps, which the docs-as-tests workflow runs. `npm run docs:check-docevals` runs the root `manni.config.yaml` site gate over every page, deterministically, with `no-todo-markers` in each domain's suite. Nothing on a page may print a dollar figure, because the tool counts inference calls and reports none.

★ follows the rule above. The imported strategy's P0 pages carry it, and its P1 and P2 pages do not.

| Page | ★ | Notes |
|---|---|---|
| Overview (`docevals/index.mdx`) | ★ | Mirrors the sibling overviews' hero. What an eval and a grader are, the 60-second proof from a real `--deterministic-only` run, and a goal router into the seven sections. Serves every journey. |
| Get started (`docevals/get-started/index.mdx`) | ★ | Install, `init`, one assertion, one run, one real finding, one CI step. Minimum vocabulary: the reader reaches a finding without meeting "capability suite". |
| How docevals works (`docevals/get-started/how-docevals-works.mdx`) | ★ | The eval, grader and verdict model and the four-grader hierarchy. Sits after the quickstart on purpose. |
| Write evals (`docevals/evals/index.mdx`) | ★ | The frontmatter contract, with array shorthand and object form, `suite`, skipping, and inline and referenced evals. |
| Write good assertions (`docevals/evals/write-good-assertions.mdx`) | ★ | `assertion`, `evidence` and `examples` as one mechanism, and the two-reviewer test. The page that does most for Sara. |
| Deterministic checks (`docevals/evals/deterministic-checks.mdx`) | ★ | The `command` and `tool:regex` graders, the generate path for a plain-language command eval, and where the checks other domains own run instead. |
| Named evals and suites (`docevals/evals/named-evals-and-suites.mdx`) |  | Named evals, suites, criteria, `target-pass-rate`, resolution order, and `list` as the dry run. |
| Regression vs capability (`docevals/evals/regression-vs-capability.mdx`) |  | Why `regression` is the default, and how suite targets carry the nuance a binary verdict seems to lose. |
| Severity and findings (`docevals/evals/severity-and-findings.mdx`) |  | `error` fails, `warning` and `notice` report. Severity inversion kept for findings nobody will gate on. |
| Adopt at scale (`docevals/adopt/index.mdx`) | ★ | `fill`, `--dry-run` before write, and proposals cached before the gate, so re-gating is free. |
| Retrofit a legacy corpus (`docevals/adopt/retrofit-a-legacy-corpus.mdx`) |  | The baseline ratchet. Scope first, `baseline:`, `--write-baseline`, read `removed`, the per-rule-per-file limit. The highest-consequence page in the adopt set. |
| Promote to deterministic (`docevals/adopt/promote-to-deterministic.mdx`) |  | `promote` reports by default; `--write` is a deliberate act. |
| Move an annotated corpus into a manifest (`docevals/adopt/move-evals-to-a-manifest.mdx`) |  | `manni meta relocate` lifts the eval keys out of every page into one collection manifest. The run before and the run after, side by side, plus where the writers go afterwards and the three refusals. |
| Review generated scripts (`docevals/adopt/review-generated-scripts.mdx`) |  | Generated scripts are version-controlled source, and reviewing them is why they are files. |
| Run it in CI (`docevals/ci/index.mdx`) | ★ | The GitHub Actions recipe, `-f github`, `paths:` on the trigger, and the cache step. A third-party action in any recipe is pinned to a full SHA, which Devin checks. |
| Exit codes and annotations (`docevals/ci/exit-codes-and-annotations.mdx`) | ★ | `0`/`1`/`2` and who each routes to, annotations, `--fail-on-review` as a policy fork, the baseline in CI. |
| Untrusted pull requests (`docevals/ci/untrusted-pull-requests.mdx`) | ★ | The highest-consequence page in the section. One execution path, one grant, and why it is not a fork defense. The same-repo job gate and the fork job. |
| CI recipes (`docevals/ci/recipes.mdx`) |  | GitLab CI, Jenkins, pre-commit. |
| Local models and CI (`docevals/ci/local-models.mdx`) |  | A `llama-cpp` judge in CI only on a GPU runner. Measured CPU-runner times and unstable verdicts. Then the alternatives. Deterministic CI, judging locally with `--ai-only --since`, a hosted provider with a secret, or a cached GPU-runner job. |
| Caching and turn budgets (`docevals/ci/cost-and-caching.mdx`) |  | `judge.maxTurns` and `fill.maxTurns` in turns, which skip rather than abort. Content-addressed caching, what invalidates an entry, and the CI cache key. No dollar figure. |
| Consume results (`docevals/ci/consume-results.mdx`) |  | `-f json`, `-f html`, and the `docevals` namespace of the TypeScript API. |
| Trust the judge (`docevals/judge/index.mdx`) | ★ | Reproducibility, the ensemble, consensus (`partial` counts as fail, an errored run counts against), and the confidence zones. |
| Calibrate (`docevals/judge/calibrate.mdx`) |  | The golden set, `--seed`, agreement, the 70% floor and why the fix is the assertions, `judge.falsePositiveAlert`. |
| Human review (`docevals/judge/human-review.mdx`) |  | `review` with and without arguments, persistence, expiry on page change, a repeat offender as a diagnosis. |
| Choose a provider (`docevals/judge/choose-a-provider.mdx`) |  | `provider` and `model`, the family's top-level `providers:` connection settings, detection, and the four providers, including a self-hosted endpoint and `claude-cli` with no key. `--local` as the CI recipe for pages that must not leave the runner. The security-review answer. |
| Fix a failing eval (`docevals/fix/index.mdx`) | ★ | The triage table on the first screen. No subject dependencies. |
| FAQ (`docevals/fix/faq.mdx`) |  | The failures that are not the contributor's to fix, and the recurring questions. |
| Reference (`docevals/reference/index.mdx`) | ★ | The shelf index. A navigation page. |
| CLI reference (`docevals/reference/cli.mdx`) | ★ | Every command and flag, including `--collection`. Guarded by `npm run docs:check-cli`. Source of truth: `src/docevals/cli.ts`. Serves every journey. |
| Configuration reference (`docevals/reference/configuration.mdx`) | ★ | Every `docevals:` key with type and default, in camelCase, including `provider`, `model`, `execution.allow` and the turn budgets. How `collections:` supplies the pages, and a pointer to the family's `providers:` map on meta's configuration page. |
| Frontmatter reference (`docevals/reference/frontmatter.mdx`) | ★ | Every eval field and the resolution order. Where the eval keys live, including the manifest an HTML or XML page needs, and what `body` is in each format. |
| Graders reference (`docevals/reference/graders.mdx`) | ★ | The four kinds in the registry with their options, and the exit `2` for a grader nobody registered. |
| Output and exit codes (`docevals/reference/output-and-exit-codes.mdx`) | ★ | The seven formats and the exit codes. |
| Files and state (`docevals/reference/files-and-state.mdx`) |  | The `.manni/docevals/` layout: caches, reviews, the golden set, generated scripts, and the baseline file. |
| Glossary (`docevals/reference/glossary.mdx`) |  | eval, grader, assertion, evidence, suite, criterion, ensemble, consensus, confidence zone, calibration, regression and capability. A vocabulary page. |

### `graph/` (the knowledge graph)

The eighth domain's content set, under `docs/src/content/docs/graph/`, written here
rather than imported: moose-kg brought sources and an ADR log, not pages. Its
tree is the same intent-based shape as the siblings', with sections by job and
a flat reference shelf the journeys deep-link into. The nav gains a `graph` group
after `docevals`, with an Overview link and eight groups autogenerated from the
matching directories:

```
Overview — "What are you trying to do?" router + a 60-second proof
│
├─ Get started          (Maya)
├─ Explore the graph    (Maya)
├─ Fill the vocabulary  (Maya)
├─ Keep a golden set    (Maya)
├─ Run it in CI         (Devin)
├─ Publish the graph    (Devin)
├─ Govern the graph     (Sara)
├─ Fix a failing check  (Theo)   (highest traffic; no prerequisites)
└─ Reference            (lookup shelf)
```

Three placements are deliberate. `explore/` is apart from `get-started/`,
because asking the graph questions is a journey a reader returns to. The
quickstart is one they take once. `publish/` is apart from `ci/`, because
gating and shipping are different jobs. Burying the export in a CI recipe loses
the reader who came for retrieval. `govern/` is a section rather than
reference. "Whose rules are these, and how do I add mine?" decides whether a
team adopts the check at all.

Two constraints hold across the section. `fix/index.mdx` has no subject
dependencies: its reader arrives from an annotation and has read nothing else.
And every page that presents a command carries inline Doc Detective steps over
`test/graph/fixtures/dd/`, which the docs-as-tests workflow runs. A sample
transcript therefore cannot drift from what the binary prints.
`npm run docs:check-graph` builds a graph of this section and checks it against
the bundled shapes. It reads the root `manni.config.yaml`, so each page's
`{page}.meta.yaml` manifest reaches the graph as it reaches `manni meta validate`.

Three drift guards read these pages directly, in
`test/graph/unit/{schema-sync,vocabulary}.test.ts`. The configuration page must
name the page vocabulary and the bundled shapes file in force. The library-API
page must name only coverage symbols the entry point exports. And no page may
spell a measured-field count other than the real one. A fourth guard pairs with
the section rather than reading it. `docs/public/graph/ns.ttl` must be
byte-identical to the newest `ns/graph/ns-<version>.ttl`, because that file is
what the namespace IRI dereferences to.

The section has no glossary page of its own. `manni term` owns the glossary (proposals 0052 and 0073), so each graph term is a `type: term` page in the family termbase under `meta/reference/glossary/`. The reference shelf links there, and each journey page names the terms it covers in `concepts:`.

| Page | ★ | Notes |
|---|---|---|
| Overview (`graph/index.mdx`) | ★ | A hero with three actions, including a direct link to the graph playground. What is already a graph in a docset. A 60-second proof from a real `build` / `stats` / `check` run. A goal router into the eight sections. Carries the load-bearing claim that nothing is inferred from prose. Serves every journey. |
| Get started (`graph/get-started/index.mdx`) | ★ | Build, read `stats`, ask one `query`, run `check`, write the config with `graph init`. Minimum vocabulary: the reader reaches an orphan and a concept collision without meeting "SHACL". Source of truth: `src/graph/commands/{build,stats,query,check,init}.ts`. |
| How manni graph works (`graph/get-started/how-graph-works.mdx`) | ★ | What becomes a node and an edge, and the fifteen `graph:` keys. The harvest rule (deeper wins, per fact), near-miss warnings, determinism, and git as a detected fact. Sits after the quickstart on purpose. Source of truth: `src/graph/core/{analyze,derive,harvest}.ts`, `src/graph/schema.ts`. |
| Explore the graph (`graph/explore/index.mdx`) | ★ | `stats` read in order, `query`'s three patterns, and `search`. The questions prose cannot answer. Source of truth: `src/graph/commands/{stats,query,search}.ts`. |
| See what a change affects (`graph/explore/impact.mdx`) | ★ | `traverse` with `--reverse`, `--impact`, `--depth`, `--predicates` and the three scope filters. Why a graph walk beats a text search, and how to find the node to start from. Source of truth: `src/graph/commands/traverse.ts`, `src/graph/runtime/traverse.ts`. |
| Fill the vocabulary (`graph/fill/index.mdx`) | ★ | `--dry-run` first, the status vocabulary, the confidence bar, `--fields`, the turn budget, `--local`, and the SHACL guardrail. Then the `meta-provenance` review loop, where deleting the entry is how you sign off. No dollar figure anywhere. Source of truth: `src/graph/commands/fill.ts`, `src/graph/core/fill-guard.ts`, `src/graph/llm/`. |
| Keep a golden set of reader questions (`graph/questions.mdx`) | ★ | One small docset, walked through `graph fill --fields sample-questions` drafting pinned questions, then the review in the YAML diff. Then `foundThreshold` as the gate, with a miss fixed in the page rather than the question. A golden-set file holds a cross-page question and a gap. A moved answer is re-pinned by an offline run, and `graph export questions` hands the set to an eval tool. Retrieval only, so the page never says manni judges an answer. Every transcript is captured from the built binary. Source of truth: `src/graph/core/questions.ts`, `src/graph/commands/{fill-questions,check,export}.ts`. |
| Run it in CI (`graph/ci/index.mdx`) | ★ | The two-step job, `fetch-depth: 0`, and `-f github` annotations on a finding with no line. Then the 0/1/2 contract, and the ramp-in that raises severity rather than weakening rules. Says why there is no findings baseline. Source of truth: `src/graph/reporters/github.ts`, `src/shared/run.ts`. |
| Publish the graph (`graph/publish/index.mdx`) | ★ | `graph publish` first, as the one command that builds and writes every set-up artifact into one directory. Then each export target on its own, the localization manifest, and vectors per language through `manni vector build`. Then the browser runtime that never generates, `x-manni-graph-output` as the decision about what ships, and the delivery rule for agent-facing output. Publish on the run that gated it. Source of truth: `src/graph/commands/{publish,export}.ts`, `src/vector/commands/build.ts`, `src/graph/core/{iirds-package,search-index,localizations}.ts`, `src/graph/runtime/`. |
| Serve the docs to an agent (`graph/serve/index.mdx`) | ★ | The chunk artifact and the optional MCP SDK as prerequisites, then the `.mcp.json` registration and one `lookup` call with its three sections and each passage's proof. Then the steering tools, `--withhold` as a floor no tool argument lowers, refusals as answers, and the three start-up failures. Source of truth: `src/graph/commands/{serve,retrieve}.ts`, `src/graph/runtime/retrieve.ts`. |
| Retrieve in a browser or from a script (`graph/retrieve-from-a-script/index.mdx`) | ★ | `createRetriever` and one `lookup` call, then the worked example's Ask AI worker, type-checked from `test/graph/fixtures/ask-worker/worker.ts`. Using `provenance` and the section as the role, ingesting the rows into a hosted vector DB, and the HTTP store protocol. Then the model download, `withhold` per call, and the two errors. Starts with the in-docs playground in `docs/src/components/RetrievePrototype.astro`. It exposes all four retriever calls, their passages and proof, inspectable call and JSON results. Optional WebLLM answers use a bounded selection of those passages. It is site code and not a package export. Source of truth: `src/graph/runtime/retrieve.ts`, `src/graph/runtime/chunks.ts`. |
| Govern the graph (`graph/govern/index.mdx`) | ★ | Why emergent failures need a graph, and the bundled shapes as a floor. Extending them, and that naming shapes replaces rather than adds. The `sh:severity` mapping onto the family scale, `x-manni-graph-output`, and the three curated pointers a machine may never claim. Source of truth: `shapes/graph/shapes-1.1.1.ttl`, `src/graph/core/{shacl,graph-output}.ts`. |
| Coverage (`graph/govern/coverage.mdx`) | ★ | The twelve measured document rows with what fills each. The two negative predicates left unmeasured on purpose. The section table that is reported and never gated, and the per-field threshold map. Ratchet, do not set. Guarded by the field-count drift test. Source of truth: `src/graph/core/coverage.ts`, `src/graph/commands/stats.ts`. |
| Fix a failing check (`graph/fix/index.mdx`) | ★ | The four parts of a finding line, on the first screen. Then the common findings, rule by rule, with what to change. No subject dependencies. Source of truth: `src/graph/core/shacl.ts`, `src/graph/reporters/`, `test/graph/fixtures/dd/`. |
| Reference (`graph/reference/index.mdx`) | ★ | The shelf index, plus the three versioned contracts: the page vocabulary, the shapes, and the namespace document. A navigation page. |
| CLI reference (`graph/reference/cli.mdx`) | ★ | Ten commands. Every argument, flag and value-default, and the exit codes. Guarded by `npm run docs:check-cli`. Source of truth: `src/graph/cli.ts`. Serves every journey. |
| Configuration reference (`graph/reference/configuration.mdx`) | ★ | Every `graph:` key with type and default, in camelCase. Then how the family's `collections:` and `providers:` reach this tool, and the keys that moved or went. Guarded by two drift tests. Source of truth: `src/graph/core/{config,config-schema.json}`, `src/shared/{collections,providers}.ts`. Serves every journey. |
| Library API reference (`graph/reference/library-api.mdx`) | ★ | The `graph` namespace, and the dependency-free browser runtime published beside it. Guarded by the coverage-symbol drift test. That is why the entry point re-exports `SECTION_COVERAGE_FIELDS`. Source of truth: `src/graph/index.ts`, `src/graph/runtime/index.ts`, `src/graph/embed/index.ts`. |

### `tracevals/` (adherence evals for agent session traces)

The ninth domain's content set, under `docs/src/content/docs/tracevals/`, imported from moose-tracevals with the tool. The section order is the one it arrived with and is kept, because it is a journey order rather than an alphabet. The nav gains a `tracevals` group after `graph`, with an Overview link and eight groups autogenerated from the matching directories:

```
Overview — "What do you want to do?" router + a 30-second proof
│
├─ Get started           (Maya)
├─ Declare what to check (Maya)
├─ Check each turn       (Maya)
├─ Run it in CI          (Devin)
├─ Trust the judge       (Sara)
├─ Read a failing eval   (Theo)    (highest traffic; no prerequisites)
├─ Build on tracevals    (Devin)
└─ Reference             (lookup shelf)
```

Three placements carry their own reasoning. `declare/` holds three pages rather than one. Declaring an eval, proposing evals in bulk and accounting for coverage are three journeys that share a vocabulary, not three sections of one. `triage/` is shallow and top-level for the same reason docevals' `fix/` is. Its reader arrives from a red annotation and never sees the rest of the tree. So the page must be complete on its own, with *artifact*, *eval* and *outcome* defined in place. `extend/` stays separate from `ci/consume-results` because Devin wants a file he can forward and the toolsmith wants to skip the CLI. Serving both to the end on one page serves neither.

Four constraints hold across the section. No page prints a dollar figure for what tracevals itself spends. That is because its budget is counted in turns and its telemetry reports no cost. The one exception is the `cost` grader, whose finding is about the **graded session's** spend and keeps its dollar text. No page names a default model id, because none is hardcoded: the provider comes from the family's top-level `providers:` map through `tracevals.provider`. No page shows `manni tracevals <trace>` without the verb, because 0034 removed the default subcommand. And pages that present a command carry inline Doc Detective steps, which the docs-as-tests workflow runs against the fixture session store under `test/tracevals/fixtures/`.

★ follows the rule above. The imported strategy's backbone and P0 pages carry it.

| Page | ★ | Notes |
|---|---|---|
| Overview (`tracevals/index.mdx`) | ★ | Mirrors the sibling overviews' hero. What a trace, an artifact and an eval are, the 30-second proof from a real `--deterministic-only` run, and a router into the six sections. Serves every journey. |
| Get started (`tracevals/get-started/index.mdx`) | ★ | The backbone. Install, `list` a real session, one offline run, a line-by-line read of the report including artifact coverage, and the exit code. Ends in a fork rather than one next step, because Maya leaves toward `declare/` and Devin toward `ci/`. |
| Declare what to check (`tracevals/declare/index.mdx`) | ★ | The `metadata.evals` block, colocated with the instruction it checks. The judged-or-deterministic decision, the third answer (not testable at all), and severity as a deliberate choice, since only `error` fails. |
| Propose evals with `fill` (`tracevals/declare/fill.mdx`) | ★ | The one write path, so trust is the whole page. `--dry-run` first, the gate in order with confidence last, the needs-sharpening notes as a to-do list. `--max-turns` in inference calls, and why project rules are proposed but never written. `fill` records what it wrote in `metadata.meta-provenance`. |
| Artifact coverage (`tracevals/declare/coverage.mdx`) | ★ | The six states a coverage row can be in, and the resolution order for skills, agents, slash commands and project rules. How to diagnose an unresolved reference from the `tried` list. Coverage is the honest answer to "what did you not check?". |
| Catch a broken rule before the agent hands back (`tracevals/runtime/index.mdx`) | ★ | The hook path of proposal 0079. The problem is a rule broken in the diff and found at review. Setup is one `tracevals.runtime` section plus the plugin's per-user tracevals option (proposal 0113). The hosted, local and Jev recipes are examples and never defaults. The closed list of rule formats and what a trigger is. Why a merely-read file never counts, and why spec-driven specs are left out. `check` by hand against the runtime evals fixture. What the agent sees at a block, the one repair pass, and a short note on `prepare`, `release` and the model host. Inline Doc Detective steps use the fixture with the mock provider. Source of truth: `src/tracevals/commands/{check,prepare,release}.ts`, `src/tracevals/rules/`. |
| Run it in CI (`tracevals/ci/index.mdx`) | ★ | Leads with the offline answer rather than arriving at it. `--deterministic-only` as a complete mode, `--local` for runs that must not leave the runner, and `CLAUDE_CONFIG_DIR` pinned on a shared runner. Recipes with every third-party action pinned to a full SHA. |
| Exit codes and reports (`tracevals/ci/exit-codes-and-reports.mdx`) | ★ | The exit-code contract as the API, `1` against `2`, and `needs-review` as a policy decision taken up front rather than met as an unexplained red build. |
| Consume results (`tracevals/ci/consume-results.mdx`) |  | `-f json`, `-o`, the history file, and a regression as a defined event: a check that passed before and does not now. Carries the caveat that history is local, so an ephemeral runner starts empty. Hands off to `extend/`. |
| Trust the judge (`tracevals/judge/index.mdx`) | ★ | The arithmetic, not adjectives: ensemble, consensus, zones, and a worked example. The invariant that an errored run counts against consensus and can never round into a silent pass. Provider choice through the family `providers:` map, with `--local`. The self-preference check's two axes, `session` and `criterion`, the second reading `meta-provenance`. |
| Calibrate (`tracevals/judge/calibrate.mdx`) |  | The labels file, the numbers, and which eval disagreed. `--sweep` re-scores cached verdicts for free. Disagreement exits `0`; an eval that never armed stays out of the denominator. `--max-turns` replaces the price table, so no ceiling can be silently disabled by unknown pricing. The stale-cache trap and the prompt version in the cache key. |
| Schema versioning (`tracevals/judge/schema-versioning.mdx`) |  | The evals block as a published contract at `manni:artifact-evals:1.0.0-proposal.3`. What proposal.3 changed and why (`notice` for `info`, `meta-provenance` for `eval-provenance`, the `^eval-(?!skip$)` guard). `capability` against `regression`, and why enforcement deliberately does not change. The staged ratchet. |
| Read a failing eval (`tracevals/triage/index.mdx`) | ★ | Complete in one page, with no subject dependencies. The five outcomes kept distinct, and the several unrelated causes of `SKIP` kept apart. A coverage row named as not an outcome, and "the eval is wrong" named beside "fix the behavior" and "escalate". |
| FAQ (`tracevals/triage/faq.mdx`) |  | The follow-up shelf, deliberately a second page so the first keeps its length discipline. |
| Build on tracevals (`tracevals/extend/index.mdx`) |  | The `tracevals` namespace export from `@hawkeyexl/manni`, and the plugin seam. |
| Custom graders (`tracevals/extend/custom-graders.mdx`) |  | Writing a grader, registering it through the namespace import, and loading it with `--require <module>`, repeatable, one module per occurrence. |
| Reference (`tracevals/reference/index.mdx`) | ★ | The shelf index. A navigation page. |
| CLI reference (`tracevals/reference/cli.mdx`) | ★ | Every command and flag. Guarded by `npm run docs:check-cli`. Source of truth: `src/tracevals/cli.ts`. Serves every journey. |
| Configuration reference (`tracevals/reference/configuration.mdx`) | ★ | Every `tracevals:` key with type and default, in camelCase, including `provider`, `model`, `judge.maxTurns` and `fill.maxTurns`. Points at meta's configuration page for the family `providers:` map rather than duplicating it. Carries the two config error hints: the old `provider:` object, and a kebab-case key. |
| Evals schema (`tracevals/reference/evals-schema.mdx`) | ★ | The full `metadata.evals` block shape at proposal.3, `severity` as `error \| warning \| notice`, `metadata.eval-skip`, and the reserved `eval-` prefix. No schema copy ships in the package. |
| Graders reference (`tracevals/reference/graders.mdx`) | ★ | Every grader kind with its options, including the deterministic set decidable from the trace alone, the `command` grader behind `graders.command.enabled`, and `cost` with `maxUsd` and `maxTokens`. |
| Report and exit codes (`tracevals/reference/report-and-exit-codes.mdx`) | ★ | The three formats (`pretty`, `json`, `markdown`), the JSON shape field by field, turn counts in telemetry, `reason: "turn budget"` on a skip, and the exit codes. |
| Traces (`tracevals/reference/traces.mdx`) |  | Where a session store lives, `CLAUDE_CONFIG_DIR` and the `~/.claude` fallback, what `list` and `capture` do, and how artifacts are resolved from a trace. |
| API reference (`tracevals/reference/api.mdx`) |  | The `tracevals` namespace export. Where upstream's toolsmith lands. Guarded by `npm run docs:check-api`. |
| Glossary (`tracevals/reference/glossary.mdx`) |  | trace, artifact, eval, grader, finding, outcome, implicit eval, coverage, ensemble, consensus, confidence zone, turn budget, capability and regression. A vocabulary page. |

### `family/` (the family verbs and the Claude Code plugin)

The tenth section, under `docs/src/content/docs/family/`. It holds what belongs to no single domain. `manni check` runs the checks a repo has set up, and `manni status` says which those are. The `manni` plugin runs both inside a Claude Code session. The nav gains a `family` group after `tracevals`. Every page carries `title` and `description`.

| Page | ★ | Notes |
|---|---|---|
| Gate every check (`family/check.mdx`) | ★ | Leads with the problem, a pipeline with one hand-written step per domain. `manni status` to read what is in play, then `manni check` as the one gate. The exit codes, the skipped lines in the report, and the `github` and `json` formats. "Fix first what your readers hit" reads the roll-up by persona and journey (M33). Says plainly that `a11y` stays its own step, and that `tracevals` judges each turn only inside a Claude Code session when `tracevals.runtime` exists. Source of truth: `src/family/`. |
| Keep an agent's docs green (`family/claude-code.mdx`) | ★ | The two install commands and the project-level opt-in. Turning on tracevals per user, with the plugin's option or `MANNI_TRACEVALS_HOOKS` (proposal 0113). What the agent sees at session start, what runs after an edit and before a stop, and the one repair pass. The four skills, and what `fix` forbids. The `MANNI_GENERATED_BY` export. Source of truth: `plugin/manni/`. |
| From tags to a knowledge graph (`family/concept-lifecycle.mdx`) | ★ | One small docset, walked from freeform `concepts:` to a checked graph in seven steps. The graph accepts the concepts, `term fill` bootstraps the termbase and `--crawl` extends it, and `term check` governs it with the review trail in `meta-provenance`. Then `x-manni-term` holds a field to a branch, the mappings and SKOS carry it out, and `graph check` finds each page for its `sample-questions`. `graph fill` pins those questions to their answers, and `foundThreshold` gates the reviewed set. `keyword-candidate` and `hierarchy-outside-termbase` close the loop. Every transcript is captured from the built binary over a copy of `test/fixtures/term/fill/basic/`. Links to each domain's reference rather than restating it. Source of truth: `src/term/commands/fill.ts`, `src/term/core/check.ts`, `src/graph/core/derive.ts`, `src/meta/core/validator.ts`. |
| Check a MadCap Flare project (`family/flare.mdx`) |  | Serves Maya (M1, M10, M18) and Devin (D16), over the fixture `test/fixtures/flare/widget/`. It opens with what manni reads. Topics and snippets are XHTML, a title is the one Flare shows, and cross-references and snippet references are links. The config, then `meta validate` with the title read from the first heading. How a write stays openable in Flare, and the refusal at exit 2. `graph build` and `graph stats --check` find the misspelled cross-reference, and `graph query` lists a snippet's includers. `term check` reads the glossary as a termbase, glossary term markers read as `concepts`, and a meta tag set is a schema. Ends with `manni check` in CI. Carries Doc Detective steps for the deterministic commands. Source of truth: `src/meta/extractors/html-read.ts`, `src/meta/extractors/html-write.ts`, `src/lint/parsers/html.ts`, `src/shared/xhtml.ts`, `src/term/core/readers/flare-glossary.ts`, `src/meta/core/flare-meta-schema.ts`. |
| CLI reference (`family/reference/cli.mdx`) | ★ | `check` and `status`: every argument and flag, the exit codes, and the hook-protocol table. The in-play rule per domain, and the ladder from minimal to maximal. Guarded by `npm run docs:check-cli`. Source of truth: `src/family/`. |
| GitHub Action reference (`family/reference/action.mdx`) | ★ | Every input and output of `hawkeyexl/manni@v4`, with defaults. The Action runs `manni check` unless `command` names another command. Covers the one-item-per-line rule for multi-value inputs, why globs reach manni unexpanded, and SARIF upload through `output-file`. Moved from meta's reference shelf, with a redirect. Source of truth: `action.yml`, guarded by `npm run docs:check-action`. |

### `test/` (procedure tests run by Doc Detective, and tasks attempted by synthetic users)

The eleventh domain's content set, under `docs/src/content/docs/test/`. Two verbs, `manni test procedures` and `manni test tasks`, so an overview, two journey pages and a reference shelf of one. The nav gains a `test` group after `tracevals`, with an Overview link, a link to each journey page and a Reference group autogenerated from its directory. The `tools.doc-detective.config` and `tools.claude-cli` family keys are documented on meta's configuration reference, beside `tools.vale.config`. The overview and the reference carry Doc Detective steps over `test/test/fixtures/`, which run `manni test procedures` on a passing and a failing page. The tasks page carries none, because a run needs Claude Code and a model.

| Page | ★ | Notes |
|---|---|---|
| Overview (`test/index.mdx`) | ★ | A hero page, mirroring `key/index.mdx`. The two verbs and the job-versus-tool split, with Doc Detective for `procedures` and Claude Code for `tasks`. The input precedence: paths, then `--collection`, then Doc Detective's own `input`, and why a bare run reads no collection. Then a 30-second proof, `fail.md` at exit `1` with its line and `pass.md` at exit `0`. Then the CI step with `-f github --progress`, and the same-repository gate. Ends with one `manni test tasks` run as Theo and the golden set, linking to the tasks page. |
| Attempt a task as a persona (`test/attempt-a-task.mdx`) | ★ | Serves Sara (S19), and Maya, who runs it too. Starts from a plain-text task, `manni test tasks <page> --task "…" --persona theo --workspace …`. Reads the report: `completed`, `followed-the-docs`, the constraint warnings and the account. Then persona fields and constraints, with `tools.claude-cli.mcpConfig` for a browser. Fixes the page, then frames journeys as the golden set of synthetic tasks. Writes T1's `evals:` by hand, two of them deterministic, runs `--journey t1`, and a bare run for the whole set. Ends with the URL start, turns and cost, and the safety note. No Doc Detective steps. Source of truth: `src/test/cli.ts`, `src/test/core/judge-run.ts`. |
| Record when a page was last verified (`test/record-last-verified.mdx`) |  | Declare the Doc Detective tests that verify a page in `verified-by`, and read the `passed`, `version` and `last-verified` Doc Detective writes on a pass (proposal 0098). Then validate the write with `manni meta validate`. manni writes neither field. Source of truth: `src/meta/schemas/stewardship/1.2.0.json`. |
| CLI reference (`test/reference/cli.mdx`) | ★ | `procedures` and `tasks`; every argument and flag, the output formats, the json format of `procedures` as Doc Detective's report verbatim, and the exit codes. For `tasks`, how runs are assembled, what manni passes Claude Code, the role prompt, what the judge sees and the evals on every run. Every usage error with its stderr, the parity breaks, and the ladder from minimal to maximal. Guarded by `npm run docs:check-cli`. Source of truth: `src/test/cli.ts`. |

### `strategy/` (audiences, personas and journeys)

The twelfth domain's content set, under `docs/src/content/docs/strategy/`. An overview, two how-tos and a reference shelf of two. One how-to joins reader traffic to the records, and the other rests personas on evidence. Each page's `journeys:` field names the journeys it serves. The nav gains a `strategy` group after `site`. It holds an Overview link, a link to each how-to, and a Reference group autogenerated from `strategy/reference/`. Each record type has a schema of its own, in `docs/content-strategy/schemas/`, applied through `meta.overrides`. The traffic page carries the section's one Doc Detective step. Every sample is captured from the built binary over `test/fixtures/strategy/`, or over this repository.

| Page | ★ | Notes |
|---|---|---|
| Overview (`strategy/index.mdx`) | ★ | A hero page, mirroring `term/index.mdx`. What a record is, the three types and their parent fields, and the page fields the check reads, sidecars included. The rule that a field is checked only once its type has records. The collection and the meta override that set it up, then `list`, `get` and `check` over the `clean` and `failing` fixtures. Sara's S21: share one strategy across repositories, with the side-by-side layout, what a borrowed file reports, the CI checkout and the `jq` join. Ends with the family verbs. Source of truth: `src/strategy/commands/`, `src/strategy/core/`. |
| Measure against traffic (`strategy/traffic.mdx`) |  | Sara's S18. What the page-views export holds, and the committed query with its one route line. The bash and PowerShell 5.1 runs. The four row kinds and their columns, the overlap warning, and what `exit_rate` cannot say. Then what to do about an `unplanned` page, a journey with no views and an `unmatched` URL, and the limits. Carries the section's Doc Detective step, over `test/fixtures/strategy/traffic/`. Source of truth: `docs/content-strategy/traffic.sql`. |
| Rest personas on evidence (`strategy/evidence.mdx`) |  | S20's how-to for Sara. Where evidence lives, and the gitignore trap. Goals and pains as fields, pinned by pointer with `cite add record#/pains/0`, and a body line pinned as on any page. The schema requirement, the 1.3.0 override and the `{page}.citations.yaml` manifest that require evidence. Then each drift and its repair, the two jobs for private evidence, a jq recipe and the known limits. Every sample is captured over `test/fixtures/strategy/evidence/`. Source of truth: `src/cite/core/pointer.ts`, `src/cite/commands/add.ts`, `src/cite/commands/update.ts`. |
| CLI reference (`strategy/reference/cli.mdx`) | ★ | `list`/`get`/`check`; every argument and flag, each output shape, the `strategy:` config keys, exit codes, and every usage error with its stderr. Guarded by `npm run docs:check-cli`. Source of truth: `src/strategy/cli.ts`, `src/strategy/core/config.ts`. |
| Check rules (`strategy/reference/rules.mdx`) | ★ | The six rules with default severity and meaning, one real run breaking each, and what fixes each. Theo lands here from a `Guide:` link. Source of truth: `src/strategy/core/check.ts`, `src/strategy/core/severity.ts`. |

### `vector/` (a semantic index of the pages)

The thirteenth domain's content set, under `docs/src/content/docs/vector/`. Two verbs, `manni vector build` and `manni vector search`, so an overview and a reference shelf of two. The nav gains a `vector` group after `test`, with an Overview link and a Reference group autogenerated from its directory. Every page that presents a command carries inline Doc Detective steps over `test/graph/fixtures/dd/` with the offline `mock` model. They write to `.tmp/dd-vector`, so they never add sidecars beside the graph pages' own fixture output.

| Page | ★ | Notes |
|---|---|---|
| Overview (`vector/index.mdx`) | ★ | A hero page, mirroring `site/index.mdx`. Why a reader's words miss a page, then the two verbs and a 60-second proof over the fixture. How the rows stay joined to the graph by node IRIs, the one directory beside `graph.out`, the model download and the cache. Then publish, `graph search` and `status` as the places the domain meets the others. Serves D13, M18 and M29. Source of truth: `src/vector/commands/{build,search}.ts`. |
| CLI reference (`vector/reference/cli.mdx`) | ★ | `build` and `search`, with every argument and flag and both json shapes. A ladder from minimal to maximal per verb, every usage error with its stderr, and the exit codes. Guarded by `npm run docs:check-cli`. Source of truth: `src/vector/cli.ts`. |
| Configuration reference (`vector/reference/configuration.mdx`) | ★ | Every `vector:` key with type and default, `byLanguage`, the tested models, the schema refusals, and the before and after from `graph.embed` with its refusal. Source of truth: `src/vector/core/{config,config-schema.json}`, `src/graph/core/config.ts` for the refusal. |

### Supporting / project

| Page | ★ | Notes |
|---|---|---|
| Slimmed README | ★ | Hook, badges, 5-line quickstart, links into site. Lives at repo root, not in site. Serves every journey. |
| CONTRIBUTING.md | ★ | Dev setup, red/green TDD, Conventional Commits, how to add an extractor. Serves no journey. |

---

## Source-of-truth mapping

Reference pages must never contradict the source code. Before writing any Reference page, cross-read the corresponding file:

| Reference page | Source file(s) |
|---|---|
| CLI reference | `src/meta/cli.ts` (the domain's program), `src/cli.ts` (the umbrella that mounts it) |
| `query` command reference | `src/meta/commands/query.ts`, `src/meta/core/projection.ts`, `src/meta/core/collections.ts`, `src/meta/core/checks.ts` (the column convention), `src/meta/reporters/query.ts`, `src/meta/cli.ts` (the flag gates) |
| TypeScript API reference | `src/index.ts`, the built `dist/index.d.ts` (guarded by `scripts/check-api-reference.mjs`) |
| Configuration reference | `src/meta/core/config.ts` |
| Schema resolution reference | `src/meta/core/resolve-schema.ts`, `src/meta/core/schema-registry.ts`, `src/meta/core/validator.ts` |
| Supported formats reference | `src/meta/extractors/index.ts`, individual extractors, `src/meta/extractors/frontmatter-write.ts` (writability) |
| Output formats & exit codes | `src/meta/reporters/index.ts`, `src/meta/reporters/fill.ts`, `src/shared/severity.ts` (the shared three levels), `src/shared/run.ts` (the exit-code contract) |
| Encrypted fields (`meta/schemas/encrypted-fields.mdx`) | `src/meta/core/encrypted.ts`, `src/meta/core/validator.ts`, `src/shared/encryption.ts`, `src/shared/encryption-key.ts` |
| Field location (`meta/schemas/field-location.mdx`) | `src/meta/core/location.ts`, `src/meta/core/relocation.ts`, `src/meta/commands/relocate.ts`, `src/meta/commands/validate-offer.ts`, `src/meta/reporters/relocate.ts` |
| `fill`: CLI reference §`fill` (flags, drift-checked), Run `fill` under a data-egress policy (what is sent and kept), Retrofit step 7 (the journey) | `src/meta/commands/fill.ts`, `src/meta/commands/fill-prompt.ts`, `src/meta/commands/fill-types.ts` |
| Built-in OKF schema | `src/meta/schemas/okf/0.1.json` |
| Built-in taxonomy schemas | `src/meta/schemas/diataxis/1.0.json`, `src/meta/schemas/tgdp/1.0.json`, `src/meta/schemas/seven-action/1.0.json`, `src/meta/core/resolve-schema.ts` (the default set) |
| Built-in schemas (registry) | `src/meta/core/schema-registry.ts` (the id list), `src/meta/core/resolve-schema.ts` (the default set) |
| Built-in Docusaurus schemas | `src/meta/schemas/docusaurus-docs/3.10.json`, `src/meta/schemas/docusaurus-blog/3.10.json`, `src/meta/schemas/docusaurus-pages/3.10.json`; upstream: `@docusaurus/plugin-content-*` front matter reference |
| Built-in platform schemas | `src/meta/schemas/starlight/0.41.json`, `src/meta/schemas/antora/3.1.json`, `src/meta/schemas/sphinx/9.1.json`, `src/meta/schemas/myst/1.10.json`, `src/meta/schemas/hugo/0.165.json`, `src/meta/schemas/jekyll/4.4.json`, `src/meta/schemas/vitepress/1.6.json`, `src/meta/schemas/mkdocs-material/9.7.json` |
| Built-in metadata vocabularies | `src/meta/schemas/ogp/1.0.json`, `src/meta/schemas/dcmi/1.1.json`, `src/meta/schemas/microsoft-learn/1.0.json`, `src/meta/schemas/x-cards/1.0.json` |
| Element metadata | `src/meta/extractors/element-key.ts`, `src/meta/extractors/element-write.ts`, `src/meta/extractors/xml-read.ts`, `src/meta/extractors/html-read.ts`, `src/meta/core/config.ts` (`elements:`) |
| Built-in DITA schema | `src/meta/schemas/dita/1.3.json`, `src/meta/extractors/dita.ts` (`DITA_LIFTS`, `DITA_CONTENT_MODEL`) |
| The manni vocabularies and one vocabulary's page | `src/meta/schemas/<family>/1.0.0.json` and `src/meta/schemas/<family>-strict/1.0.0.json`, `src/meta/core/schema-registry.ts` (the ids) |
| One built-in schema's page | The schema's file under `src/meta/schemas/`, named in `src/meta/core/schema-registry.ts` |
| `cite` CLI reference (`cite/reference/cli.mdx`) | `src/cite/cli.ts`, guarded by `scripts/check-cli-reference.mjs` |
| `cite` configuration reference (`cite/reference/configuration.mdx`) | `src/cite/core/config.ts` |
| Citations reference (`cite/reference/citations.mdx`) | `src/meta/schemas/citations/1.0.0.json` (the entry shape, the file grammar, the hashing rule), `src/cite/core/statements.ts` (the marker forms and anchors), `src/cite/core/sidecar.ts` (the manifest channel) |
| `key` CLI reference (`key/reference/cli.mdx`) | `src/key/cli.ts`, guarded by `scripts/check-cli-reference.mjs` |
| `key` overview (`key/index.mdx`) | `src/shared/encryption-key.ts` (where the key lives, the environment rule, the git warning), `src/shared/encryption.ts` (the ciphertext shape), `src/shared/prompt.ts` (the write prompt), `src/key/` (the two verbs) |
| `key` journey pages (set up, CI) | `src/key/commands/set.ts` and `src/key/commands/rotate.ts` for behaviour, `src/key/core/config.ts` for where the key is written, `src/meta/core/reencrypt.ts` and `src/cite/core/reencrypt.ts` for what rotation rewrites, `src/key/reporters/pretty.ts` for the exact emitted strings |
| `cite` journey pages (overview, get started, set up, citations in a sidecar, require citations, public docs over private code, CI, stale windows, fix) | `src/cite/commands/{check,add,update,history}.ts` for behaviour, `src/cite/core/severity.ts` for default severities, `src/cite/core/sidecar.ts` and `src/cite/core/manifest.ts` for the manifest channel, `src/cite/reporters/pretty.ts` and `test/cite/cli.integration.test.ts` for the exact emitted strings; sample output captured from the built binary over `test/fixtures/cite/` |
| `a11y` CLI reference (`a11y/reference/cli.mdx`) | `src/a11y/cli.ts`, guarded by `scripts/check-cli-reference.mjs`, and `src/a11y/core/config.ts` for the `a11y:` keys |
| `term` CLI reference (`term/reference/cli.mdx`) | `src/term/cli.ts`, guarded by `scripts/check-cli-reference.mjs` |
| `term` configuration and rules references | `src/term/core/config.ts` for the `term:` keys and refusals, `src/term/core/severity.ts` and `src/term/core/check.ts` for the rules and their messages, `src/shared/tools.ts` for `tools:` |
| `term` terminology reference | `src/meta/schemas/terminology/1.0.0.json`, `src/term/types.ts`, `src/term/core/id.ts`, `src/term/core/readers/` |
| `term` journey pages (overview, get started, set up, move and hand off, CI, fix) | `src/term/commands/` for behaviour, and `src/term/core/writers/` for what each render holds. `src/term/core/vale.ts` and `src/term/core/writers/vale.ts` for the Vale seam and the style. `src/term/reporters/` for the exact emitted strings, with sample output captured from the built binary |
| `lint` CLI reference (`lint/reference/cli.mdx`) | `src/lint/cli.ts`, guarded by `scripts/check-cli-reference.mjs`, and `src/lint/core/rule-id.ts` for the rule-id shape |
| `lint` configuration reference (`lint/reference/configuration.mdx`) | `schemas/lint/config.json` (the keys), `src/lint/core/config.ts` (discovery, rebasing, refusals), `src/lint/core/resolve-template.ts` (the five-rung chain), `src/shared/collections.ts` |
| `lint` templates reference (`lint/reference/templates.mdx`) | `schemas/lint/template.json` (the key set), `templates/lint/tgdp/` and its `manifest.json` (the built-in set and the pin), `examples/lint/*.yaml` (every worked example on the page). Also `src/lint/core/template-registry.ts` (refs, `$ref`, `extends`, the refusals), `src/lint/core/match.ts` (the cost table and tie-breaks), and `src/lint/parsers/` (the kind matrix, printed by `manni lint tools`) |
| `lint` write a template (`lint/set-up/write-a-template.mdx`) | `src/lint/core/infer.ts` (what an inferred template does and does not claim), `src/lint/commands/templates.ts` (the `infer` plumbing and its refusals), `schemas/lint/template.json`, `examples/lint/*.yaml` and `templates/lint/tgdp/` for the loosened shapes, `src/lint/core/match.ts` for the two matcher facts |
| `lint` journey pages (overview, get started, CI, fix) | `src/lint/commands/{lint,templates,tools}.ts` for behaviour, `src/lint/core/match.ts` and `src/lint/rules/` for what each rule means, `src/lint/reporters/index.ts` (pretty, json, github, explain) and `src/lint/reporters/{sarif,junit,alignment}.ts` for the exact emitted strings. Sample output captured from the built binary over `test/lint/fixtures/`, and replayed by the Doc Detective steps on the get-started and CI pages |
| `docevals` CLI reference (`docevals/reference/cli.mdx`) | `src/docevals/cli.ts`, guarded by `scripts/check-cli-reference.mjs` |
| `docevals` configuration reference (`docevals/reference/configuration.mdx`) | `src/docevals/core/config-schema.json`, `src/docevals/core/config.ts`, `src/shared/collections.ts`, `src/shared/providers.ts` |
| `docevals` frontmatter reference (`docevals/reference/frontmatter.mdx`) | `src/docevals/schema.ts`, `src/docevals/core/resolve.ts`, `src/docevals/core/external.ts`, `src/docevals/core/write-location.ts`, `src/docevals/core/discover.ts`, `src/meta/extractors/body-offset.ts` |
| `docevals` graders reference (`docevals/reference/graders.mdx`) | `src/docevals/graders/registry.ts`, `src/docevals/graders/options.ts`, each grader under `src/docevals/graders/` |
| `docevals` output and exit codes (`docevals/reference/output-and-exit-codes.mdx`) | `src/docevals/reporters/`, `src/shared/run.ts`, `src/shared/severity.ts` |
| `docevals` files and state (`docevals/reference/files-and-state.mdx`) | `src/docevals/judge/cache.ts`, `src/docevals/fill/cache.ts`, `src/docevals/core/reviews.ts`, `src/docevals/core/baseline.ts`, `src/docevals/graders/scriptgen.ts` |
| `docevals` judge pages (trust the judge, calibrate, choose a provider) | `src/docevals/judge/judge.ts`, `src/docevals/judge/verdict-schema.json`, `src/docevals/judge/provider.ts`, `src/docevals/commands/calibrate.ts` |
| `docevals` journey pages | `src/docevals/commands/` for behaviour, `test/docevals/` for the exact emitted strings; sample output captured from the built binary over `test/docevals/fixtures/pages/` |
| `graph` CLI reference (`graph/reference/cli.mdx`) | `src/graph/cli.ts`, guarded by `scripts/check-cli-reference.mjs` |
| `graph` configuration reference (`graph/reference/configuration.mdx`) | `src/graph/core/config-schema.json`, `src/graph/core/config.ts`, `src/shared/collections.ts`, `src/shared/providers.ts`; guarded by the two `documented bundled defaults ↔ pkg.ts` cases in `test/graph/unit/schema-sync.test.ts` |
| `graph` library API reference (`graph/reference/library-api.mdx`) | `src/graph/index.ts`, `src/graph/runtime/index.ts`, `src/graph/embed/index.ts`; guarded by the coverage-symbol case in `test/graph/unit/schema-sync.test.ts` |
| `graph` coverage (`graph/govern/coverage.mdx`) | `src/graph/core/coverage.ts`, `src/graph/commands/stats.ts`, `src/graph/core/iirds.ts` for the predicate IRIs; the field count is guarded in `test/graph/unit/schema-sync.test.ts` |
| `graph` govern (`graph/govern/index.mdx`) | `shapes/graph/shapes-1.1.1.ttl`, `src/graph/core/shacl.ts` for the severity mapping and the two SKOS integrity checks, `src/graph/core/graph-output.ts` for `x-manni-graph-output` |
| `graph` journey pages (overview, get started, how it works, explore, impact, fill, CI, publish, fix) | `src/graph/commands/` for behaviour, `src/graph/core/{analyze,derive,harvest}.ts` for what becomes a triple, `src/graph/reporters/` and `test/graph/` for the exact emitted strings; sample output captured from the built binary over `test/graph/fixtures/dd/` |
| The graph namespace document | `ns/graph/ns-<version>.ttl` is the source; `docs/public/graph/ns.ttl` is the copy the IRI `https://hawkeyexl.github.io/manni/graph/ns#` dereferences to, and `test/graph/unit/vocabulary.test.ts` asserts they are byte-identical |
| `tracevals` CLI reference (`tracevals/reference/cli.mdx`) | `src/tracevals/cli.ts`, guarded by `scripts/check-cli-reference.mjs` |
| `tracevals` configuration reference (`tracevals/reference/configuration.mdx`) | `src/tracevals/core/config.ts`, `src/shared/providers.ts` (the family `providers:` map and the precedence chain) |
| `tracevals` evals schema (`tracevals/reference/evals-schema.mdx`) | `docs/proposals/0023/schemas/artifact-evals/1.0.0-proposal.3.json` (the vocabulary, bundled at build time), `src/tracevals/evals/`, `src/shared/severity.ts` |
| `tracevals` graders reference (`tracevals/reference/graders.mdx`) | `src/tracevals/graders/registry.ts`, each grader under `src/tracevals/graders/` |
| `tracevals` report and exit codes (`tracevals/reference/report-and-exit-codes.mdx`) | `src/tracevals/reporters/`, `src/tracevals/aggregate.ts`, `src/shared/run.ts`, `src/shared/severity.ts` |
| `tracevals` traces reference (`tracevals/reference/traces.mdx`) | `src/tracevals/trace/` (discovery and parsing, including `CLAUDE_CONFIG_DIR`), `src/tracevals/artifacts/` (resolution), `src/tracevals/capture/` |
| `tracevals` API reference (`tracevals/reference/api.mdx`) | `src/tracevals/index.ts` re-exported from `src/index.ts`, the built `dist/index.d.ts` (guarded by `scripts/check-api-reference.mjs`) |
| `tracevals` judge pages (trust the judge, calibrate, schema versioning) | `src/tracevals/judge/trace-judge.ts`, `src/tracevals/judge/verdict-schema.json`, `src/tracevals/judge/prompt.ts` (the prompt version in the cache key), `src/shared/providers.ts`, `src/tracevals/calibrate/` |
| `tracevals` journey pages (overview, get started, declare, fill, coverage, check each turn, CI, triage, extend) | `src/tracevals/commands/` for behaviour, `src/tracevals/fill/` for the proposal gate, `src/tracevals/history.ts` for the regression definition, `test/tracevals/` for the exact emitted strings; sample output captured from the built binary over `test/tracevals/fixtures/` |
| `a11y` journey pages (get started, CI, fix) | `src/a11y/commands/check.ts` for behaviour, `src/a11y/core/{crawl,seeds,sitemap,url}.ts` for the crawl, `src/a11y/core/analyzer.ts` for the browser seam. `src/a11y/reporters/{pretty,github,json}.ts` for the exact emitted strings, captured from a real run, because no Doc Detective step can crawl here |
| `test` CLI reference (`test/reference/cli.mdx`) | `src/test/cli.ts`, guarded by `scripts/check-cli-reference.mjs`, and `src/shared/tools.ts` for `tools.doc-detective` |
| `test` overview (`test/index.mdx`) | `src/test/commands/procedures.ts` for behaviour and input precedence, `src/test/core/doc-detective.ts` for the invocation and the command-line ceiling, `src/test/reporters/` for the exact emitted strings, captured from a real run over `test/test/fixtures/` |
| `vector` CLI reference (`vector/reference/cli.mdx`) | `src/vector/cli.ts`, guarded by `scripts/check-cli-reference.mjs` |
| `vector` configuration reference (`vector/reference/configuration.mdx`) | `src/vector/core/config-schema.json`, `src/vector/core/config.ts`, and `src/graph/core/config.ts` for the `graph.embed` refusal |
| `vector` overview (`vector/index.mdx`) | `src/vector/commands/{build,search}.ts` for behaviour, `src/graph/commands/search.ts` for the ranking and its refusals, `src/family/core/in-play.ts` for the `status` row |

---

## Phased rollout

- **Phase 1, Launch (★):** home + on-ramp, M1 anchor guide + config page, M3 overrides page. Then the D1 CI recipes + exit codes page, and the S1 + S2 schemas pages. Then the T1 fix-it page, and the full Reference shelf (7 pages).
- **Phase 2, Depth:** M2, M-cross retrofit, M4 egress page, D2, D3, S3, OKF explained, FAQ, Glossary.
- **Phase 3, Polish:** CONTRIBUTING, case studies, cross-persona refinements. A planned page can also be a journey step with `exists: false`, which `manni strategy check` reports as an `unwritten-step` notice. M1's step 2 is the case studies page.

---

## Journey walk-through test

Before declaring any ★ journey complete, run `manni strategy get <id>`. Follow its `steps` row in order, from step 1 to the last step. Then run `manni test tasks --journey <id>`, so a synthetic user who does not know the product walks the journey too. Its account names the gaps its author cannot see. Confirm:
1. A user reaches the stated outcome without leaving the track (except deliberate Reference lookups).
2. Every code example uses a `test/fixtures/` file that CI actually runs.
3. Every page has `title` and `description` frontmatter.
