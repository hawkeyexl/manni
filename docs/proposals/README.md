# Design proposals

Internal design docs for changes that are bigger than a single PR's commit message. Like `../content-strategy/` and `../maintainers/`, these live inside `docs/` but outside `docs/src/content/docs/**`. So they are **not published** to the site, and are not covered by the dogfood validation or doc-detective run.

## Status vocabulary

| Status | Meaning |
|---|---|
| `Proposed` | Written, stress-tested, not yet accepted. |
| `Accepted` | Agreed; safe to implement as written. |
| `Implemented` | Shipped. The doc stays as the rationale record. |
| `Rejected` | Considered and declined. The doc stays; the reason is the value. |
| `Superseded by NNNN` | Replaced. |
| `Superseded in part by NNNN` | Partly replaced. The later proposal names the sections that no longer hold. |

## The set

These came out of a review of the shipped product against the intent recorded in `../content-strategy/`. Each doc names the persona and CUJ it serves, and lists what it depends on. Each also carries a **Stress test** section recording what was tried against the design, and what changed as a result.

| # | Proposal | Serves | Status |
|---|---|---|---|
| [0001](0001-validation-baseline.md) | Validation baseline (ratchet) | Maya · M2 | Implemented |
| [0002](0002-ci-distribution-artifacts.md) | Packaged Action, pre-commit hook, container | Devin · D1 | Implemented (#104) |
| [0003](0003-sarif-and-junit-reporters.md) | SARIF and JUnit reporters | Devin · D3 | Implemented |
| [0004](0004-config-upward-discovery.md) | Config discovery walks up | all | Implemented |
| [0005](0005-command-parity.md) | Command parity, flags with fallbacks | all | Implemented |
| [0006](0006-gitignore-aware-discovery.md) | `.gitignore`-aware file discovery | all | Implemented |
| [0007](0007-html-xml-write-support.md) | `fill` write support for HTML (XML/DITA stay read-only) | Maya · M1 | Superseded by [0018](0018-write-support-shipped-for-all-three.md) |
| [0008](0008-remote-schema-durability.md) | Remote schema durability | Devin · D2 | Implemented |
| [0009](0009-publish-builtin-schemas.md) | Publish built-in schemas at stable URLs | Sara · S1 | Implemented |
| [0010](0010-init-and-schema-inference.md) | `docmeta init` and schema inference | Maya · M1 / Sara · S1 | Partly shipped. `infer` landed; `init` rejected by [0019](0019-no-docmeta-init.md) |
| [0011](0011-fill-in-content-strategy.md) | Fold `fill` into the content strategy | strategy debt | Implemented |
| [0012](0012-fill-cost-and-privacy.md) | `fill` cost, privacy, and offline operation | Maya · M4 / Devin · D1 | Superseded by [0017](0017-fill-egress-and-bounds.md) |
| [0013](0013-cleanup-dead-code-and-exit-codes.md) | Dead code, unpopulated fields, usage exit codes | correctness | Implemented |
| [0014](0014-empty-input-is-not-success.md) | An empty input set is not success | correctness | Implemented |
| [0015](0015-schema-trust-boundary.md) | A trust boundary for document-supplied schemas | Devin · D2 / Sara · S3 | Implemented |
| [0016](0016-flag-ownership.md) | Which command owns a flag, and where it may be written | all (CLI surface) | Accepted |
| [0017](0017-fill-egress-and-bounds.md) | What `fill` sends, and how to bound it | Maya · M4 / Devin · D1 | Superseded in part by [0048](0048-docevals-domain.md) |
| [0018](0018-write-support-shipped-for-all-three.md) | Write support shipped for HTML, XML **and** DITA | Maya · M1, M4 / Theo · T1 | Superseded by [0020](0020-element-metadata.md) |
| [0019](0019-no-docmeta-init.md) | `docmeta init` is rejected, not deferred | Maya · M1 | Accepted |
| [0020](0020-element-metadata.md) | Element metadata in XML and HTML, and the DITA schema it unblocks | Sara · S1 / Maya · M1, M4 | Implemented |
| [0021](0021-frontmatter-as-a-database.md) | The corpus is a database: `docmeta query` | Devin · D1, D3 / Maya · M2 | Implemented (#120) |
| [0022](0022-sql-write-back.md) | Write-back: an UPDATE against the corpus edits the files | Maya · M2, M4 / Devin · D3 | Implemented (#122) |
| [0023](0023-metadata-vocabularies.md) | The docmeta metadata vocabularies. Nine ids, drafts and worked examples under [0023/](0023/), reviewed publicly at the site's Proposals page | Sara · S1 / S2 | Proposed; superseded in part by [0063](0063-the-graph-vocabulary.md) and [0067](0067-registering-the-vocabularies.md) and [0070](0070-defaults-register-strict.md) |
| [0024](0024-standard-sql-vocabulary.md) | Standard SQL vocabulary: DML edits the files, DDL edits the schema | Maya · M2, M3 / Sara · S1, S3 / Devin · D3 | Implemented (#125, #126) |
| [0025](0025-query-dry-run-polarity.md) | query writes by default, `--dry-run` previews | Devin · D4 / Maya · M2 | Implemented |
| [0026](0026-corpus-checks-are-findings.md) | Corpus checks are findings, as named `checks:` in config, run by `validate` | Devin · D4 / Maya · M2 | Implemented (#132) |
| [0027](0027-named-collections.md) | Named collections, which are override groups as SQL views | Devin · D4 / Maya · M2 | Superseded by [0041](0041-collections.md) |
| [0028](0028-ddl-type-bridge.md) | The DDL type bridge, with formats as column types and enums as CHECK IN | Sara · S1, S3 / Maya · M2, M3 | Implemented (#135) |
| [0029](0029-query-for-scripts.md) | query for scripts: CSV output and bound parameters | Devin · D3, D4 | Implemented (#133) |
| [0030](0030-query-schema-flag.md) | `-s/--schema` on `query`: naming the contract DDL evolves | Sara · S1, S3 / Maya · M2, M3 | Implemented (#139) |
| [0031](0031-input-formats-notebooks-and-markdoc.md) | The input-format gap: Jupyter notebooks and Markdoc in, standalone data files out | Maya · M1, M4 / Sara · S1, S2 | Proposed |
| [0033](0033-manni-monorepo.md) | One package, one bin: docmeta becomes `manni meta`, in a new repository | Maya · M1, M2 / Devin · D1, D2 / Theo · T1 | Implemented |
| [0034](0034-command-grammar.md) | The command grammar: `manni <domain> <subcommand> [<subcommand>] [<arguments>]`, one separator per list, and what a plan must show | all (CLI surface) | Accepted |
| [0035](0035-a11y-domain.md) | The `a11y` domain: `manni a11y check` crawls a site and scores every page with axe-core, in a browser it finds rather than downloads | Devin · D1, D3 | Implemented |
| [0036](0036-a11y-fix.md) | `manni a11y fix`: deterministic repairs to local HTML for the rules that need no human decision; the rest reported as manual | Theo · T1 / Maya · M1 | Proposed |
| [0037](0037-sidecar-metadata.md) | Sidecar metadata, a private manifest joined to public documents | Maya · M1, M2 / Devin · D1, D4 / Sara · S1 | Implemented; superseded in part by 0047 |
| [0038](0038-sidecar-url-manifests.md) | A URL form of `sidecars[].file`, fetched every run with a bearer token from the environment | Devin · D1, D2 / Maya · M1 | Implemented |
| [0039](0039-sidecar-join.md) | `join`: a sidecar keyed by a frontmatter field, so a rename cannot orphan an entry; two pages sharing a value is a finding on both | Maya · M1, M2 / Devin · D4 / Sara · S3 | Implemented |
| [0040](0040-derived-metadata.md) | Derived metadata, with managed stewardship fields stamped from git, CODEOWNERS, GitHub and GitLab by `manni meta derive`, and a stale stamp reported by `validate` | Maya · M1, M2 / Devin · D4 / Theo · T1 | Implemented (#19); superseded in part by 0047, [0069](0069-merge-safe-stamps.md) and [0072](0072-derived-dates-are-utc-days.md) |
| [0041](0041-collections.md) | `collections:`, the family-level home for document sets and their external metadata; `sidecars` becomes `externalMetadata` on a collection and `--collection <name>` scopes a run | Maya · M1, M2 / Devin · D1, D4 / Sara · S1 | Implemented; superseded in part by [0068](0068-a-manifest-owns-what-the-marks-say.md) |
| [0042](0042-command-source.md) | The `command` source: a managed field derived by an argv the config names, so `verified-against` can be checked against the product's own version | Maya · M1, M2 / Devin · D4 / Sara · S2 | Implemented (#21); superseded in part by 0047 |
| [0043](0043-resolved-reads.md) | Resolved reads, where a third read-only view `resolved` holds the asserted value or the derived one, with `_origin` naming which. `get` derives by default | Maya · M1, M2 / Devin · D4 / Theo · T1 | Implemented (#22) |
| [0044](0044-citations-and-drift.md) | Citations and drift, which pin a claim to source lines so `manni cite` can check the pin | Devin · D4 / Theo · T1 / Maya · M2 / Sara · S1 | Implemented (#17); superseded in part by [0056](0056-several-ids-per-marker.md), [0067](0067-registering-the-vocabularies.md) and [0097](0097-the-source-end-derives-its-baseline.md) |
| [0045](0045-family-encryption-key.md) | A family encryption key: `encryptionKey:`, `manni key`, and `x-manni-encrypt` for metadata that must not appear in plain text | Sara · S1 / Devin · D5 / Maya · M5 | Implemented (#17); superseded in part by 0047 |
| [0046](0046-provenance-pins.md) | Provenance pins, where `provenance` records which machine wrote which body lines as a range and an integrity hash stamped by `manni meta derive`. Field attribution becomes one `meta-provenance` shape across the family | Maya · M8 / Sara · S1 / Devin · D4 | Implemented (#34); superseded in part by [0063](0063-the-graph-vocabulary.md), [0069](0069-merge-safe-stamps.md), [0071](0071-blank-lines-carry-no-authorship.md) and [0077](0077-graph-reads-every-format-lint-parses.md) |
| [0047](0047-field-location.md) | A field's preferred location, `x-manni-location` set to `page` or `external`, marked on every vocabulary field. `manni meta relocate` moves values between the pages and a collection's manifest, and every writer follows the manifest | Sara · S1 / Maya · M4 | Implemented (#37); superseded in part by [0051](0051-graph-domain.md), [0063](0063-the-graph-vocabulary.md) and [0068](0068-a-manifest-owns-what-the-marks-say.md) |
| [0048](0048-docevals-domain.md) | The `docevals` domain, where moose-docevals folds in as `manni docevals` and takes the family's collections, severity, formats, providers, the 0023 draft and 0046's records. Its content strategy joins the family's, and its ADR log closes at 01045 | Devin · D10, D11 / Sara · S8–S11 / Maya · M11–M15 / Theo · T6 | Proposed; superseded in part by [0073](0073-docevals-grades-what-no-other-domain-owns.md) |
| [0050](0050-lint-domain.md) | The `lint` domain: `manni lint check` runs every configured job and `manni lint structure` checks a page against its doctype template. Verbs name the job, config names the tool behind it | Maya · M10 / Devin · D9 / Theo · T5 | Implemented (#11) |
| [0051](0051-graph-domain.md) | The `graph` domain, where moose-kg folds in as `manni graph`. It takes the family's collections, input flags, severity, formats, providers and turn budget, and `meta-provenance`. Its page block is `graph:`, defined by the built-in `manni:graph:1.0.0`. `x-manni-graph-output` says which fields a published graph carries. graph reads it from the set meta resolves, and stewardship 1.1.0 carries the first marks. `manni term` owns the concepts. The imported `validate` gives way to `manni meta validate`, and the ADR log closes at 01040 | Maya · M18–M20 / Devin · D12, D13 / Sara · S12 / Theo · T7 | Proposed; superseded in part by [0077](0077-graph-reads-every-format-lint-parses.md), [0086](0086-one-concept-scheme-from-termbase-to-graph.md) and [0089](0089-findings-say-what-to-do.md) |
| [0052](0052-term-domain.md) | The `term` domain. A term is a flat record with `type: term`, read from every format in one-per-file and many-per-file shapes. `manni term` checks the set, lints definitions and writes a Vale style. It renders the set to any format | Sara · S6 / Maya · M9 / Devin · D8 | Accepted; superseded in part by [0063](0063-the-graph-vocabulary.md) and [0084](0084-tbx-lossless-and-multilingual-terms.md) |
| [0053](0053-claim-history.md) | Claim history. A claim that no longer holds is read against the page's history, from the newest commit whose page held the pin. `check` says since when, and `claim-reanchored` separates a layout change from an edit | Maya · M5 / Theo · T2 / Devin · D5 | Implemented (#73); superseded in part by [0097](0097-the-source-end-derives-its-baseline.md) |
| [0054](0054-marker-reanchoring.md) | Re-anchoring misplaced cite markers. A marker line inside a paragraph is `marker-misplaced`, a warning. `update` moves it where `add --marker` writes markers, and re-pins when the old pin still holds | Maya · M5 / Theo · T2 / Devin · D5 | Implemented (#68) |
| [0055](0055-following-a-source.md) | Following a source across files, and inside a changed range. A pin that holds nowhere in its file is searched for in the files a commit touched, so a rename reads `source-moved` rather than `source-missing`. A changed source carries the span its pinned lines now cover, and `update --accept` re-mints there | Maya · M5 / Devin · D5 / Theo · T2 | Proposed; superseded in part by [0097](0097-the-source-end-derives-its-baseline.md) |
| [0056](0056-several-ids-per-marker.md) | Several ids per marker. A marker's payload becomes one or more ids separated by spaces, so a paragraph that supports several claims carries one comment instead of six. `add --marker` joins the marker that is already there | Maya · M5, M6 / Theo · T2 | Implemented (#112) |
| [0057](0057-uncovered-claims.md) | Uncovered claims, judged once and recorded. `manni cite claims` asks a model whether each uncovered run of body lines asserts behaviour, and writes every verdict to a committed file. `check` reports `claim-uncovered` from that file alone, so it still calls no model and opens no socket | Maya · M5 / Devin · D5 | Proposed |
| [0058](0058-a-manifest-per-page.md) | A manifest per page. `externalMetadata[].file` takes one placeholder, `{page}`, so a collection keeps each page's external metadata in a file named after that page. A concrete `file` keeps today's meaning | Maya · M6 / Devin · D5 | Superseded by [0060](0060-a-manifest-per-page-as-built.md) |
| [0059](0059-a11y-crawl-exclusions.md) | Keeping the a11y crawl out of part of a site: `--exclude <glob>` repeatable, an `a11y.exclude:` key, globs matched against the URL path, and `summary.excluded` | Devin · D1, D3 | Proposed |
| [0060](0060-a-manifest-per-page-as-built.md) | A manifest per page, as built. 0058 with its four review questions answered. Two refusal rows dropped, because main had them. Two refusals added, for two pages resolving one file and for a `query` rename of a page whose values live in its per-page manifest | Maya · M6 / Devin · D5 | Implemented (#117) |
| [0061](0061-lint-template-grammar.md) | The lint template format is an ordered list of rules rather than a map. It gains one occurrence vocabulary, heading alternation and repeating groups. A matcher aligns sections to rules by cost | Sara · S7 / Maya · M10 / Theo · T5 | Implemented (#11); superseded in part by [0088](0088-findings-say-what-the-template-asks-for.md) |
| [0062](0062-dita-ot-answers-structure.md) | DITA Open Toolkit becomes a second tool for the structure job, not a new verb. It catches what lives between files: conref, keyref, xref and image targets. The parser also gains a `.ditamap` vocabulary | Maya · M10 / Devin · D9 / Theo · T5 | Implemented (#11) |
| [0063](0063-the-graph-vocabulary.md) | The `graph` vocabulary. The page block `kg:` becomes `graph:`, defined by `manni:graph:1.0.0-proposal.1`, which is the kg draft renamed. `manni term` reads `graph.concepts`, and the kg drafts stay as the family's history | Sara · S1 / Maya · M1 | Proposed |
| [0064](0064-severity-and-the-exit-code.md) | a11y's severity floor is also its exit-code gate, deliberately, because axe assigns the level and no config moves one | Devin · D7 | Implemented |
| [0065](0065-content-model.md) | One content model for the family. It names the block kinds a page is made of, for `manni lint` and Doc Detective alike. It also gives the method for naming the next one | all (the body of a page) | Implemented for lint (#11) |
| [0066](0066-strict-vocabulary-overlays.md) | Strict overlays for the proposed vocabularies. Each draft gets `manni:<family>-strict:1.0.0-proposal.1`, which holds only the constraints strict adds, such as BCP 47 for `language`. A team stacks it beside the open draft | Sara · S1 | Implemented (#129); superseded in part by [0067](0067-registering-the-vocabularies.md) |
| [0067](0067-registering-the-vocabularies.md) | Registering the vocabularies. The eleven vocabularies and their strict overlays register as built-ins at `1.0.0`, 22 ids in all. Core drops `locale`, and the default set does not change | Sara · S1 / Maya · M1 | Implemented (#130); superseded in part by [0070](0070-defaults-register-strict.md) |
| [0068](0068-a-manifest-owns-what-the-marks-say.md) | A manifest owns what the marks say. `externalMetadata[].keys` becomes optional, and a manifest without it owns every field the page's schemas mark `external` | Maya · M6 / Sara · S1 | Implemented (#131) |
| [0069](0069-merge-safe-stamps.md) | Merge-safe stamps by default. A `derive:` block without `fields` manages owner, created, last-updated and provenance where each page's schemas claim them. Two evidence rules keep such stamps current after a squash merge, and one recorded hole remains | Devin · D5 / Maya · M2 | Implemented (#132) |
| [0070](0070-defaults-register-strict.md) | The vocabularies by default, registered schemas and `strict`. The default set grows to eleven, `meta.schemas` adds to it unless `defaults: false`, `meta.register` names local schemas by `$id`, and `strict: true` stacks each strict version beside its base | Maya · M1 / Sara · S1 | Implemented (#134); superseded in part by [0074](0074-stewardship-graph-output.md) |
| [0071](0071-blank-lines-carry-no-authorship.md) | Blank lines carry no authorship. A provenance range never starts or ends on a blank line, and a blank-only range is not written. A stamp drawn the old way reads stale once | Maya · M8 / Devin · D4 | Implemented (#135) |
| [0072](0072-derived-dates-are-utc-days.md) | Derived dates are UTC days. A commit's author date names its day in UTC, and today is the UTC day. A stamp derived in the author's offset reads stale once | Devin · D4 / Maya · M2 | Implemented (#147) |
| [0073](0073-docevals-grades-what-no-other-domain-owns.md) | docevals grades only what no other domain owns. The registry is `ai`, `command`, `human` and `tool:regex`, an unregistered grader is a usage error, and pages validate against the shipped `manni:evals:1.0.0` | Maya · M11 / Devin · D11 | Proposed |
| [0074](0074-stewardship-graph-output.md) | Stewardship 1.1.0 keeps people out of published graphs. It marks `owner`, `stakeholders` and `reviewed-by` `x-manni-graph-output: false`, the default set moves to it, and `graph build` reads its marks from the set meta resolves, so `graph.schemas` goes | Maya · M18 / Sara · S1 | Implemented |
| [0075](0075-time-windows-and-execution-in-the-evals-domains.md) | Time windows and execution in the evals domains. Both select by age with `--newer-than <duration>`, both run command evals by default, and config and flags only narrow what runs | Devin · D10, D11 / Maya · M11 | Proposed |
| [0076](0076-artifact-evals-1-1-0-tool-order.md) | artifact-evals 1.1.0 names `tool-order`. Both artifact-evals ids register again at `1.1.0` beside `1.0.0`, strict names eleven graders, and tracevals reads `1.1.0` | Sara · S14, S3 / Maya · M21 | Proposed |
| [0077](0077-graph-reads-every-format-lint-parses.md) | graph reads every format lint parses. HTML, XML, AsciiDoc and reStructuredText build through lint's parsers, `--ext` defaults to lint's walk set, and `fill` writes through meta's writers | Maya · M18, M19, M20 | Proposed; superseded in part by [0125](0125-madcap-flare-projects.md) |
| [0078](0078-family-check-status-and-claude-code-plugin.md) | Two family verbs, `manni check` and `manni status`, and a Claude Code plugin. `check` runs every check a repo has set up, `status` says which those are, and a hook envelope on stdin changes the scope and output. It never changes the checks | Devin · D16 / Maya · M24 | Superseded in part by [0079](0079-tracevals-checks-each-turn-against-the-rules-it-read.md), [0089](0089-findings-say-what-to-do.md), [0103](0103-the-plugin-serves-the-graph-and-keeps-page-metadata-current.md), [0109](0109-manni-check-ranks-findings-by-the-readers-they-reach.md) and [0113](0113-the-plugins-tracevals-hooks-are-each-users-to-turn-on.md) |
| [0079](0079-tracevals-checks-each-turn-against-the-rules-it-read.md) | tracevals checks each turn against the rules it read. At Stop and SubagentStop, `manni check` judges the last turn against every agent-instruction file that governed it. A confident violation blocks once. A fast model judges in the loop, a stronger one extracts rules outside it, and a model host keeps local models loaded | Maya · M25 | Implemented (#163). Superseded in part by [0080](0080-tracevals-holds-a-session-to-what-it-was-asked-and-the-procedures-it-ran.md); superseded in part by [0083](0083-runtime-evals-the-rename.md); superseded in part by [0113](0113-the-plugins-tracevals-hooks-are-each-users-to-turn-on.md) |
| [0080](0080-tracevals-holds-a-session-to-what-it-was-asked-and-the-procedures-it-ran.md) | tracevals holds a session to what it was asked and the procedures it ran. Every rule is judged against the session so far, and blocks only on what the last turn did or claimed. Typed prompts, an approved plan and touched specs become rule sources, and a skill's procedure is read as rules | Maya · M25 | Implemented (#163) |
| [0081](0081-tracevals-reads-the-system-prompt-the-session-ran-under.md) | tracevals reads the system prompt the session ran under. The snapshot Claude Code records becomes a rule source. Its default rules are reported and never block. A replaced system prompt or a user output style blocks like any rule | Maya · M25 | Implemented (#171) |
| [0082](0082-a-site-domain-runs-the-docs-site.md) | A site domain runs the docs site. `manni site start`, `build` and `preview` detect the framework from the site's files and run its command. The port comes from the local collection `url:`, and `site.commands` overrides any verb | Maya · M26, M7 / Devin · D7 / Theo · T3 | Superseded in part by 0095 |
| [0083](0083-runtime-evals-the-rename.md) | Runtime evals, the rename. The section 0079 named `tracevals.conformance` is `tracevals.runtime`. The old key fails with exit 2 and names the new one, and in-play detection still sees it | Maya · M25 | Implemented (#176) |
| [0084](0084-tbx-lossless-and-multilingual-terms.md) | TBX in both directions, lossless and multilingual. A v2 or v3 termbase reads into the set and writes back without loss, one term per language joined on `id`. `manni:terminology:1.1.0` names every TBX-Basic and TBX-Linguist category | Devin · D8 / Sara · S6 | Accepted |
| [0085](0085-test-domain-runs-doc-detective.md) | The `test` domain runs Doc Detective. `manni test run` reports in the family's exit codes and formats. Doc Detective's config supplies the input, and the docs-as-tests workflow runs the command | Devin · D16 / Maya | Implemented (#160); superseded in part by [0104](0104-synthetic-users-attempt-tasks-in-the-docs.md) |
| [0086](0086-one-concept-scheme-from-termbase-to-graph.md) | One concept scheme, from the termbase to the graph. Term pages and freeform concepts feed one SKOS scheme. `manni term fill` turns the concepts pages name into term pages. `term check` gains the integrity rules a thesaurus needs. Terms map outward and travel as SKOS, `x-manni-term` holds a field to the termbase, and `graph check` finds each page by its sample questions | Sara · S6 / Maya · M18 / Devin · D12 | Implemented (#184–#190, #195); superseded in part by [0087](0087-a-golden-set-of-reader-questions.md) |
| [0087](0087-a-golden-set-of-reader-questions.md) | A golden set of reader questions, pinned to their answers. A sample question can pin the lines that answer it, and a golden-set file holds questions that span pages or have no answer. `graph fill` drafts and pairs them unreviewed, `graph check` reports the set's health, and `graph export questions` hands it to outside eval tools | Maya · M18, M20 / Devin · D12 | Implemented (#191–#195); superseded in part by [0100](0100-citations-from-more-than-one-checkout.md) |
| [0088](0088-findings-say-what-the-template-asks-for.md) | Findings say what the template asks for. Each structure finding carries its template rule, the rule's author-facing `description` and the template's `guide`. A misplaced section reports `section-order`, and `manni lint templates show` prints a template's shape | Theo · T5 / Sara · S7 | Implemented (#205) |
| [0089](0089-findings-say-what-to-do.md) | Findings say what to do, across the family. Every domain's finding carries one `guidance` object, naming the rule that judged it, what that rule is for and a guide. One shared renderer prints it in every format. Each message says what to do, and `manni check` and `manni graph check` gain SARIF | Theo · T1–T8 / Maya · M24 / Devin · D3, D16 / Sara · S1, S12 | Implemented (#206–#212) |
| [0090](0090-served-passages-carry-their-proof.md) | Served passages carry their proof. A provenance record gives each passage its pin status, its merge-safe dates and its page's eval verdicts. `graph retrieve` and the `graph serve` MCP server return it with structured refusal. `graph check` asks the golden set through `retrieve`, a field reaches agent output unless its marks keep it out, and `graph export llms` writes `llms.txt` from frontmatter | Devin · D13 / Maya · M24, M27 / Sara · S1 | Implemented (#224–#228); superseded in part by [0103](0103-the-plugin-serves-the-graph-and-keeps-page-metadata-current.md) |
| [0091](0091-mine-sessions-for-the-questions-the-docs-missed.md) | Mine agent sessions for the questions the docs missed. `manni tracevals gaps` finds each moment an agent left the docs for the source, the user, the web or a workaround. An opt-in judge phrases the question, and `--draft` adds it to a golden-set file. Gated on a corpus of product users, because this repo's own sessions gave 3 useful moments in 70 | Maya · M27 | Proposed |
| [0092](0092-how-long-a-pin-stood-stale.md) | How long a pin stood stale, and which releases shipped it. `manni cite history` walks the git history and reports each window in which a source pin held nowhere, the releases tagged inside it and the total time. It is a report and exits `0`. No cosmetic filter, since this repo's history shows whitespace explains under 1% of breaks | Devin · D5, D18 / Maya · M5 | Implemented |
| [0093](0093-rot-forecast.md) | Rot forecast, a review queue ordered by expected drift. A backtest on this repository found that a per-range commit rate ranks drift worse than file churn, and its probabilities lose to a constant. It recommends not building `manni cite forecast` | Maya · M5 / Devin · D5 | Rejected |
| [0094](0094-pinned-screenshots.md) | A screenshot is pinned to the step that takes it. An image joins a collection as an asset, with metadata from its manifest alone. Its `manni:screenshot` pin names the Doc Detective step and hashes both ends. `manni test run` reports a drifted capture as an error, and `manni test update --accept` re-mints the pin | Maya · M28 / Devin · D17 / Theo · T9 | Rejected |
| [0095](0095-provenance-on-the-live-site.md) | Provenance on the live site. `manni site annotate` joins each pin and statement in the chunk artifact to its built block, by lines and then by text, and never breaks a tie. It writes `data-manni-*` attributes and one JSON island per page, and no visible mark. The rehype plugin `@hawkeyexl/manni/site/rehype` stamps each block's lines | Maya · M5, M26, M32 / Devin · D13 | Implemented |
| [0096](0096-contradictions-between-pages.md) | Contradictions between pages, judged once and recorded. `manni graph contradictions` pairs typed value claims about one subject and asks a model about each pair. `graph check` reports a recorded contradiction with no model | Maya · M18 / Devin · D12 / Theo · T7 | Rejected |
| [0097](0097-the-source-end-derives-its-baseline.md) | The source end derives its baseline. A pin that no longer holds is read against the source's history, from the newest commit that held it. The recorded `commit-sha` is a hint, so a squash, rebase or cherry-pick merge costs nothing, and `update --recommit` records the squash commit | Theo · T2 / Devin · D5 | Implemented |
| [0098](0098-verification-metadata.md) | Verification metadata, and how any tool writes manni metadata. `verified-by` lists the checks that verify a page or a pin, and `last-verified` is the oldest pass among them. Stewardship 1.2.0 and citations 1.1.0 carry them, and the tools that run the checks write them. A guide tells any tool where and how to write manni metadata | Maya · M5, M30 / Sara · S1, S16 | Implemented |
| [0099](0099-inline-metadata-statements.md) | Inline metadata statements. A `meta` comment carries one JSON object of fields for the block below it. Its pin follows the citations hashing rule, and each field validates against the page's schemas. A heading statement describes its section, and the graph carries both | Maya · M30, M31 / Sara · S16 | Implemented; superseded in part by [0101](0101-a-pin-ignores-every-statement-in-its-lines.md) |
| [0100](0100-citations-from-more-than-one-checkout.md) | Citations from more than one checkout. `cite.repos` names each checkout, and `source.repo` in citations 1.2.0 records which one an entry cites. One run checks a page that rests on two repositories. Every read stays inside the entry's checkout, and `add` names the repo where the root lacks the file. Every strict overlay now moves in lockstep with its vocabulary | Maya · M5 / Devin · D5 / Theo · T2 | Implemented (#231) |
| [0101](0101-a-pin-ignores-every-statement-in-its-lines.md) | A pin ignores every statement in its lines. Before hashing, every `meta` statement inside the anchored lines is cut out, a `<data>` carrier whole, and a line the cut left blank is dropped. A tool writing into a nested statement, or a statement moved onto or off its own line, keeps every pin | Maya · M30, M31 / Sara · S16 | Implemented |
| [0102](0102-a-strategy-domain-holds-pages-to-their-personas-and-journeys.md) | `manni strategy` reads one record per audience, persona and journey, and `check` holds every page's `audiences:`, `personas:` and `journeys:` to them | Sara · S17 / Theo | Implemented (#232); superseded in part by [0108](0108-a-claim-can-be-a-metadata-value.md) |
| [0103](0103-the-plugin-serves-the-graph-and-keeps-page-metadata-current.md) | The plugin serves the graph and keeps page metadata current. The plugin's MCP server starts with every session where collections exist. It publishes the graph when it is missing or older than the checkout, and again after the checkout changes. A Read of a collection page hands the agent every field it stores, in the page and its sidecars, and again when they change. `meta get --all-fields` and the `collections` key on its JSON are what the hook reads | Maya · M24 / Devin · D19 | Implemented (#235); superseded in part by [0107](0107-a-page-read-brings-the-records-it-names.md) and [0110](0110-author-facing-content-in-the-graph.md) |
| [0104](0104-synthetic-users-attempt-tasks-in-the-docs.md) | Synthetic users attempt tasks in the docs. `manni test tasks` starts Claude Code as a persona on a plain-text task or a journey, from a page or a URL. It then judges the trace and workspace against the docs it had. A write-in task is judged on completion and adherence only, and journeys with `evals:` are the golden set. `manni test run` becomes `manni test procedures` | Sara · S19 / Maya | Proposed |
| [0105](0105-a-citation-finding-names-the-readers-of-its-page.md) | A citation finding names the readers of its page. Its github, sarif and junit text ends with the personas and journeys its page serves, and the pretty report rolls the findings up by reader | Devin · D5 / Maya · M5 | Implemented (#240) |
| [0106](0106-a-journeys-steps-name-the-pages-that-carry-it.md) | A journey's steps name the pages that carry it. `manni strategy` resolves each step's `doc`, as a repo path or through `graph.routes`, and gives it a state. Four rules hold the steps to their pages, and `get`, `list` and the JSON show steps and coverage | Sara · S17 / Theo · T1 | Implemented (#239) |
| [0107](0107-a-page-read-brings-the-records-it-names.md) | A page read brings the records it names. `meta get` adds `records: [{ type, id, file }]` when a requested `audiences`, `personas`, `journeys` or `audience` value names a strategy record. The plugin's Read hook lists key fields first, then one reference per record. It keeps the reply under Claude Code's limit of 10,000 characters | Maya · M24 | Implemented (#241); superseded in part by [0112](0112-borrowed-strategy-records.md) |
| [0108](0108-a-claim-can-be-a-metadata-value.md) | A claim can be a metadata value. On a strategy record, `manni cite add record.md#/pains/0` pins one value by JSON Pointer and a hash of its canonical JSON, in `manni:citations:1.3.0`. `check` reads it current, moved, changed or missing, and every other page keeps today's behaviour | Sara · S20 / Maya · M5 | Implemented (#242) |
| [0109](0109-manni-check-ranks-findings-by-the-readers-they-reach.md) | `manni check` ranks every check's findings by the personas and journeys their pages serve, worst first. One block in `pretty`, `impact` in `json`, one leading `::notice` in `github` and `properties.impact` in `sarif`. A repository with no records prints what it printed before | Maya · M33 / Devin · D16 | Implemented (#243) |
| [0110](0110-author-facing-content-in-the-graph.md) | Author-facing content in the graph, on by default. Strategy records are typed as audiences, personas and journeys, with edges from the pages that name them. `--no-authoring` and `graph.authoring: false` leave out the records and every value a schema marks external. The plugin publishes into its data directory | Sara · S17 / Maya · M24 | Implemented (#247) |
| [0111](0111-an-eval-can-ask-the-judge-to-read-a-page-as-its-personas.md) | An eval can ask the judge to read a page as its personas. An `ai` eval with `options: { readers: personas }` is judged as the persona records its page names, read from their descriptive fields. The cache key covers the rendered readers, and `--since` counts a persona edit. Everywhere else the run is today's, byte for byte | Sara · S8, S9 | Implemented (#244) |
| [0112](0112-borrowed-strategy-records.md) | Borrowed strategy records. A record or page read from outside the run's directory is borrowed. `strategy check` files no finding in it, counts it as `(N borrowed)` and `summary.borrowed`, and tells a kept copy to go. A borrowed journey's steps are `unchecked`, and `meta get` names borrowed records | Sara · S21 | Implemented (#249) |
| [0113](0113-the-plugins-tracevals-hooks-are-each-users-to-turn-on.md) | The plugin's tracevals hooks are each user's to turn on. A per-user plugin option, `tracevals`, sets `MANNI_TRACEVALS_HOOKS=1`, and only then do `capture`, `prepare`, SubagentStop, `release` and the turn judgement at Stop run. A committed `tracevals.runtime` section alone judges nothing on a contributor's machine | Maya · M25 / Theo | Implemented (#248) |
| [0114](0114-browser-graph-explorer.md) | A D3 browser explorer for docs, strategy records and author-facing metadata, with graph/list navigation and mobile controls | Sara · S17 / Maya · M18 | Implemented (worktree) |
| [0115](0115-show-the-whole-graph.md) | Show every node and connection with one action; use canvas for large graphs instead of limiting the node count | Maya · M18 / Sara · S17 | Implemented (worktree) |
| [0116](0116-node-colors-and-readable-labels.md) | Consistent type colors and readable, collision-aware labels in both graph renderers | Maya · M18 / Sara · S17 | Implemented (worktree) |
| [0117](0117-fullscreen-and-page-metadata-filters.md) | Fullscreen exploration and shareable filters over page metadata, including content type | Maya · M18 / Sara · S17 | Implemented (worktree) |
| [0118](0118-relationship-tooltips.md) | Inspect relationship labels and directions by hovering or tapping graph connections | Maya · M18 / Sara · S17 | Implemented (worktree) |
| [0119](0119-hover-neighborhood-highlighting.md) | Highlight a hovered node and its direct connections while dimming the rest of the graph | Maya · M18 / Sara · S17 | Implemented (worktree) |
| [0120](0120-pinned-node-highlighting.md) | Keep a clicked node and its direct connections highlighted while exploring | Maya · M18 / Sara · S17 | Implemented (worktree) |
| [0121](0121-click-background-to-release-highlight.md) | Release a pinned highlight by clicking outside nodes in the graph | Maya · M18 / Sara · S17 | Implemented (worktree) |
| [0122](0122-node-selection-shifts-focus.md) | Focus the explorer's neighborhood on the selected node automatically | Maya · M18 / Sara · S17 | Implemented (worktree) |
| [0123](0123-whole-graph-start-and-random-node.md) | Open the whole graph by default and discover nodes with a dice button | Maya · M18 / Sara · S17 | Implemented (worktree) |
| [0124](0124-random-node-searches-the-whole-graph.md) | Let random-node discovery jump beyond the current neighborhood | Maya · M18 / Sara · S17 | Implemented (worktree) |
| [0125](0125-madcap-flare-projects.md) | Read and write MadCap Flare projects across meta, lint, graph, term, docevals and site | Maya · M1, M10, M18 / Devin · D16 / Sara · S6 | Implemented (#257, #258, #259, #260, #261) |
| [0127](0127-add-adopts-a-marker-written-first.md) | `cite add` adopts a marker written ahead of its entry, with or without `--marker`. The entry pins the text the marker anchors, and the body does not change | Maya · M5 / Theo · T2 | Implemented (#276) |
| [0128](0128-vector-domain.md) | `manni vector` builds and queries embeddings without a graph, keyed by graph node IRIs. `baseIri` moves to the top level | Devin · D13 / Maya · M18, M29 | Implemented (#291, #292) |
| [0129](0129-evals-on-lint-templates.md) | A lint template carries `evals`, which `manni docevals` grades on every page lint routes to it, between suite and page. The built-in TGDP templates ship TGDP's guidance as blocking `ai` evals | Sara · S7 / Maya · M12 | Implemented (#299) |
| [0130](0130-resolve-includes-before-assessing-prose.md) | lint and docevals expand a page's includes before assessing it, in Markdown, MDX, AsciiDoc and rST. A partial is assessed through its includer, and a finding reports at the directive with the file it came from | Maya · M10, M12 | Implemented (#302) |
| [0131](0131-vale-rules-from-the-whole-entry.md) | `term write -f vale` reads a designation's `casing` and `allowed-phrases` and a term's `casing-exempt-scopes`, and bans a retired label with no replacement. `--project-subset` writes one collection's terms | Maya · M9 | Implemented (#314) |
| [0132](0132-shard-procedure-tests.md) | `manni test procedures` passes any option it doesn't know to the Doc Detective run it starts, as written. Doc Detective's own `--shard <index>/<total>` splits the docs-as-tests workflow across four runners. An empty shard passes, and shards are not merged | Devin · D17 | Implemented (#317) |
| [0133](0133-review-by-round-effort-and-evidence.md) | The Claude PR review follows `REVIEW.md`, knows its round, and posts only findings a second agent confirms. It never requests changes, and approves only a maintainer's own PR. A separate security pass runs first | Contributors; no CUJ | Implemented (#318); superseded in part by [0137](0137-one-model-for-every-review.md) |
| [0134](0134-risk-tiers-and-one-required-check.md) | CODEOWNERS lists the High paths, which need the maintainer. Everything else merges on the Claude bot's approval. One required check, `all-checks`, waits for all the others | Contributors; no CUJ | Implemented (#319) |
| [0135](0135-measure-the-reviewer.md) | A weekly report on review rounds, reverts and finding outcomes, and an eval that runs the reviewer on past pull requests that shipped a bug | Contributors; no CUJ | Implemented (#320); superseded in part by [0137](0137-one-model-for-every-review.md) |
| [0136](0136-count-the-reviewers-subagents.md) | A review that launched too few subagents fails and loses its approval. The next review starts from the last commit whose review passed. The eval does not score such a run | Contributors; no CUJ | Implemented (#321) |
| [0137](0137-one-model-for-every-review.md) | Every Claude review uses Opus 5.5, whatever paths the pull request touches. The sensitive paths still set the effort | Contributors; no CUJ | Implemented (#321) |
| [0138](0138-citations-for-pages-outside-git.md) | `manni cite` pins claims in Word files, Confluence pages and anything a command can print. manni reads those pages and never writes them. `cite show` prints the line numbers, and `--offline` checks every source without a token | Maya · M5 / Devin · D5 | Implemented (#334, #339, #340, #341) |
| [0139](0139-notion-read-by-manni.md) | `manni cite` reads a Notion page itself, given the name of a token's variable. It reads blocks rather than Markdown, so a pin holds. Notion keeps no version manni can read, so a change has no baseline | Maya · M5 / Devin · D5 | Implemented |

0014 was not in the original review. It surfaced while stress-testing 0004, and is the most severe item in the set. **docmeta currently exits `0` when it validates nothing at all**, including when an explicitly named file does not exist.

0015 was reserved by 0008 § stress test 6 and written later. A document's `$schema` outranks config. So in a repo that takes outside pull requests, a contributor can pick the schema their own file is judged against. The file that opts out of the standard is the one that passes. It adds an opt-in constraint; it does not narrow what `$schema` may reference by default.

0017 is the first proposal written under `CLAUDE.md § Supersede a proposal, never amend it`. It supersedes 0012 rather than correcting it. 0012's evidence grep searched for `sent to` while the docs said `sends`, so it concluded no page documented `fill`'s egress when one had for two weeks. The gap it was reaching for is real, and narrower. The docs say *that* content is sent, never *what*, *how much*, or *what is kept*. 0017 answers it mostly by changing the behavior rather than describing it.

0011 shipped much smaller than it was written, and the reason is worth recording because it is the same lesson as 0017's. By the time it was implemented, most of what it asked for had already been done *incidentally* by the proposals downstream of it. 0017 added the M4 CUJ and the egress page while implementing itself, and 0001 renumbered the retrofit page's steps underneath it. What was left was the part no other proposal had a reason to touch. That is the retrofit row's missing M4 tag, the dangling `fill` source-of-truth row, and the two persona sentences. The proposal was not amended to match. It was implemented as written, and the items already satisfied were verified page by page rather than assumed. That check is what turned up the last published-page gap, which no proposal had named. The T1 fix-it page recommends `fill` without ever linking to the M4 egress page.


## Sibling tools' logs

A folded-in tool brings the decision log it kept as a separate project. Those
records stay as written, under their own numbering, and the domain's `00NN`
proposal above is what states how the tool works inside manni.

| Tool | Log | Records |
|---|---|---|
| docevals | [docevals/](docevals/README.md) | 00001–00004 and 01000–01045, imported from moose-docevals at 670e62b. Closed at 01045 by [0048](0048-docevals-domain.md); later docevals decisions are in this series |
| lint | [lint/](lint/README.md) | 01001–01008, imported with the tool. 01007 is superseded by [0050](0050-lint-domain.md) |
| graph | [graph/](graph/README.md) | 01000–01040, imported from moose-kg at 9f14ba6, with [`DESIGN.md`](graph/DESIGN.md), the phase roadmap those ADRs were taken under. Closed at 01040 by [0051](0051-graph-domain.md); later graph decisions are in this series |
| tracevals | [tracevals/](tracevals/README.md) | 01000–01033, imported from moose-tracevals at fed983b. Closed at 01033 by [0049](0049-tracevals-domain.md); later tracevals decisions are in this series |

## Dependency order

At a glance, so a planning pass does not have to reconstruct it from 29 headers.

```
0014 ──┬─> 0006          (0006 can turn a gate into a silent no-op without 0014)
       └─> 0001          (a ratchet makes "0 findings" normal, so 0014 first)

0004 ──┬─> 0001          (baseline paths must resolve config-relative)
       ├─> 0003          (SARIF needs repo-root-relative URIs)
       └─> 0006          (both need the repo root / .git boundary)

0001 ──┬─> 0003          (shared FieldError identity — see below)

0008 ──┬─> 0009          (publishing adds URL refs that must stay durable)
       └─> 0015          (0008 reserved it; --offline is the accidental guard)
0015 ──> 0009            (0009 normalizes document $schema URLs; constrain first)
0011 ──> 0012 ──> 0017   (0012 is the content gap 0011's journey walk exposes;
                          0017 supersedes it — the gap was real, the evidence wasn't)

0021 ──┬─> 0026          (checks run on the query engine)
       ├─> 0027
       ├─> 0028
       └─> 0029
0001 ──> 0026            (check findings ride the baseline)
0024 ──┬─> 0027          (its "scope the run to one override group" remedy gets a name)
       ├─> 0028          (extends 0024's deliberately thin type mapping)
       └─> 0030          (the `--schema <ref>` its design text sketched, shipped as query's -s)

0020 ──┬─> 0031          (parent-is-the-namespace, and both channels validated, applied
       │                  to the next structured format)
0018 ──┤                 (write where you read — load-bearing once a format has two channels)
0014 ──┘                 (why an unreadable corpus errors instead of passing green)

0004, 0014, 0018, 0020, 0026 ──> 0037   (config-relative manifest keys; an orphan entry is
                                         a named input that is not there; owned keys refuse
                                         writes rather than land in the document; both
                                         channels validated, no tiebreak; the orphan check
                                         runs only on the config corpus)
0037 ──> 0038            (a remote manifest under 0008's offline, timeout and retry rules;
                          fetched every run, never cached)
0037 ──> 0039            (entries keyed by a frontmatter field; 0015's risk bounded by a
                          duplicate finding on every page that shares the value)
0040 ──> 0042            (a fifth source, `command`, on 0040's managed-field rules; the
                          config-trusts-the-operator line 0026 and 0038 drew)
0042 ──> 0043            (the derived channel gave a value two possible origins;
                          `resolved` is the view that says which one a read got)

0023 ──┬─> 0044          (the family the citations vocabulary joins as its tenth id;
       │                  source-of-truth is the page-grain anchor it refines to the line)
0033 ──┤                 (the umbrella a sibling domain mounts under, and the import rule)
0034 ──┤                 (the command grammar: no default subcommand, one separator per list)
0026 ──┘                 (a finding no Ajv keyword produced, riding the reporters and baseline)

0041 ──┬─> 0045          (encryptionKey: joins collections: as a family key, and stops discovery)
0044 ──┘                 (cite's salted hashes, which the family key and encryption replace)

0040 ──┬─> 0046          (provenance rides the derived channel; decision 2 generalized to a range)
0044 ──┤                 (the pin: body lines and an integrity hash, one hashing rule)
0023 ──┘                 (the four provenance shapes it redraws, as new drafts beside the old)

0023 ──┬─> 0047          (every vocabulary field marked page or external, as new drafts beside the old)
0041 ──┤                 (the manifest on a collection, whose keys: every move edits)
0045 ──┤                 (a schema keyword Ajv evaluates, and the one prompt the family asks)
0046 ──┘                 (provenance kept in a manifest, the exception this generalizes)

0033 ──┬─> 0048          (the umbrella and the import recipe docevals follows)
0034 ──┤                 (eight spelled verbs, no default subcommand)
0041 ──┤                 (collections: replaces docevals.files)
0046 ──┤                 (the records the self-preference check reads and fill writes)
0023 ──┘                 (the evals draft pages validate against, with no copy shipped)

0044 ──> 0053            (the claim pin, read against the page's history as the source
                          end reads its commit-sha)
0044 ──> 0054            (the rule table, the marker reading and update's repair contract it extends)

0044 ──┬─> 0055          (the pin, the statuses and the two search regimes it extends;
       │                  its stress test 15, which this supersedes in part)
0045 ──┘                 (the family key, the cite-src context and the keyed pin a moved
                          private source keeps)

0053 ──┬─> 0097          (the walk the claim end runs, which the source end now runs too)
0055 ──┘                 (the cross-file follow, whose candidate list starts at the baseline)

0044 ──┬─> 0056          (the marker, the anchor rule and the marker rules, whose
       │                  payload stress test 11 narrowed to a single id)
0034 ──┘                 (one separator per list, which is what picks the space)

0044 ──┬─> 0057          (the hashing rule, the claim search, and the rule table a
       │                  new rule joins; its no-model promise narrows to `check`)
0017 ──┤                 (the egress analysis, and fill's provider flags reused as they are)
0036 ──┘                 (the fill-shaped proposal it asked for, with the model outside the gate)

0035 ──┬─> 0064          (a11y's exit-code contract, whose floor this confirms as the gate)
0044 ──┘                 (cite's per-rule severity, the second reading of the scale)

0045 ──┬─> 0082          (a domain is a tool or a family resource with verbs; site is the second)
0041 ──┤                 (the collection url: a11y seeds from, read here for the port and host)
0034 ──┘                 (three spelled verbs, no default subcommand, argv after --)
```

The four `Proposed` SQL items (0026–0029) are independent of each other, with one exception. 0026 and 0029 both grow `query`'s `-f` value list. Each specifies the combined six-value surface, and whichever is implemented second merges into the one const. Recommended implementation order is 0026 → 0029 → 0027 → 0028, which is impact-first. The two config-touching ones (0026, 0027) land apart, so the second rebases trivially.

**Safe to start in any order, no blockers:** 0031. Its dependencies are all shipped, and the arrows above record which rules it inherits, not what it waits on. 0011 held this slot until it shipped. 0023, another `Proposed` entry, is not in this bucket. It waits on public review rather than on an implementation slot. 0044 shipped alongside its own record on `tool/cite`; its vocabulary still waits on 0023's review, its tool does not.

**Shipped so far:** everything the table above marks `Implemented`. Through 0025 that is all but 0023 (`Proposed`), 0016 and 0019 (`Accepted`, nothing to ship), and the superseded or rejected halves the Status column records. It also includes the standalone false-green guard called out in [0008 § Problem](0008-remote-schema-durability.md#problem). The dependency graph above is kept as the record of why the early set landed in the order it did.

**Next, if you want the thread continued:** the 0026 → 0029 → 0027 → 0028 order above.
(This line pointed at 0009 until 0009 shipped; the Status column, not this paragraph,
is the ground truth for what remains.)

## Shared prerequisite

0001 and 0003 both need a violation to have a **stable machine identity**, and `FieldError` does not carry one today. `toFieldError` in `src/core/validator.ts` keeps Ajv's prose `message` and discards `keyword`, `schemaPath`, and `params`. Both proposals therefore depend on the `FieldError` extension described in [0001 § Prerequisite](0001-validation-baseline.md#prerequisite-fielderror-needs-a-machine-identity). Implement it once, in whichever lands first.

## Reproducing the evidence

Every "Problem" section cites commands that were actually run against the built
CLI at `3.4.0`. To re-run them:

```bash
npm ci && npm run build
```

Then follow the transcript in the proposal. Sandboxes are disposable temp dirs;
nothing in this repo is mutated.
