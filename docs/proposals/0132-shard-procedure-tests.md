# 0132: Pass Doc Detective's own options through, and shard the procedure tests

- **Status:** Implemented (#317)
- **Serves:** Devin · D17, "Gate the docs' procedure tests with the same
  contract". Here the docs' tests take longer than a pull request should
  wait.
- **Depends on:** [0085](0085-test-domain-runs-doc-detective.md), which made
  `manni test procedures` the front end to Doc Detective and the docs-as-tests
  workflow's one test step.
- **Touches:** `src/test/cli.ts`, `src/test/commands/procedures.ts`,
  `test/test/cli.test.ts`, `test/test/procedures.test.ts`,
  `test/test/cli.integration.test.ts`, the test domain's CLI reference and
  overview pages, and `.github/workflows/docs-as-tests.yml`.
- **Verdict:** `manni test procedures` hands any option it doesn't know, and
  the arguments after it, to the one Doc Detective process it starts, as
  written. Sharding is the first use: `manni test procedures --shard 2/4`
  passes Doc Detective's own `--shard`. manni has no `--shard` flag and
  checks no value. A shard that gets no specs passes. A new `--out <path>`
  keeps Doc Detective's results file, so the workflow fans out to four shards
  and a final job joins them with `doc-detective merge`.

## Problem

This repository's docs carry about 102 Doc Detective specs. The docs-as-tests
job runs them one after another in about ten minutes, after about two minutes
of fixed setup. Every pull request that touches `docs/` or `src/` waits for
it.

Doc Detective 5.14.0 added `--shard <index>/<total>`. It sorts the specs by
`specId` and deals them round-robin, so each of four runners gets about a
quarter. `beforeAll` and `afterAll` run on every non-empty shard. manni has no
way to pass that option, or any other Doc Detective option.

The obvious workaround is Doc Detective's config. `DOC_DETECTIVE_CONFIG`
or a `shard` key in `.doc-detective.json` would reach the outer run. It would
also reach every inner run, because the docs' own steps run
`manni test procedures` and `doc-detective` themselves. Those inner runs
would test a quarter of their fixture and fail their assertions.

## Decision

1. **Unknown options go to Doc Detective, as written.** `procedures` accepts
   options it doesn't declare. The first argument that starts with `-` and
   isn't one of manni's options ends the paths. A bare `-` stays a path. That
   argument, and every later one that isn't one of manni's options, goes last
   on Doc Detective's command line, after `-o <file>`. manni's own options
   keep their meaning anywhere on the line. Everything after `--` goes to Doc
   Detective, so `-- -c dd.json` reaches Doc Detective's `-c`.
2. **Only the process manni starts gets them.** Nothing is exported to the
   environment, so a nested run never sees them.
3. **Doc Detective checks them.** manni reads none of the arguments. A bad
   value such as `--shard 5/4` fails Doc Detective with exit `2`. manni
   reports that as `Doc Detective failed (exit 2):` plus Doc Detective's own
   message, and exits `2`.
4. **An empty shard passes.** A shard of a non-empty run can get no specs,
   such as shard 4 of a 3-spec run. Its results report zero tests and carry
   `shard.specs: 0` with `shard.runSpecs` above zero. That exits `0`, with
   the same empty report `--allow-empty` gives. A run with no specs at all,
   `runSpecs: 0`, is still "found no tests", unless `--allow-empty`. manni
   reads this from the results file, not the command line.
5. **Doc Detective merges, not manni.** Each shard reports and exits on its
   own slice, in every format, unchanged. `--out <path>` copies Doc
   Detective's results file to `<path>` as written, creating its folder. It
   does so even for a shard that got no specs. The workflow uploads each
   shard's file. A `merge` job runs `doc-detective merge` on them after every
   shard, passed or failed. The merge is the whole run's verdict. It fails
   with exit `2` when a shard is missing, appears twice, or ran on another
   checkout. A matrix of independent jobs can't catch that. A passthrough `-o` can't do this:
   manni reads the results from its own `-o`, and Doc Detective keeps the
   last one.
6. **Without Doc Detective options, nothing changes.** Nothing is appended.
7. **The workflow runs four shards.** Setup costs about two minutes on every
   runner, so four shards take a twelve-minute job to about five. More
   shards add runners faster than they save time.

### Why a passthrough, not a `--shard` flag

The first version of this proposal gave manni a `--shard` flag. manni checked
the value and forwarded it. The maintainer rejected that design in review.
`manni test procedures` is a front end to Doc Detective. The arguments it
doesn't handle belong to Doc Detective, so manni hands them over as written
rather than handling them. A manni flag per Doc Detective option is a second copy of
Doc Detective's interface. It drifts when Doc Detective changes, and every new
option waits on a manni release. The passthrough gives every Doc Detective
option for the cost of one rule about where the paths end.

## Worked example

Devin's docs-as-tests job takes twelve minutes. He turns it into a matrix.

```yaml
strategy:
  fail-fast: false
  matrix:
    shard: [1, 2, 3, 4]
steps:
  - run: manni test procedures -f github --progress --shard ${{ matrix.shard }}/4
```

`-f github` and `--progress` are manni's. `--shard 2/4` isn't, so it goes to
Doc Detective. Shard 2 tests about 25 specs and prints its annotations and
summary line.

```text
$ manni test procedures -f github --progress --shard 2/4
::error file=docs/src/content/docs/meta/fill.mdx,line=88,title=Doc Detective::Returned exit code 2. Expected one of [0]. …
26 tests: 25 passed, 1 failed, 0 warnings, 0 skipped
exit 1
```

The matrix fails, and the annotation names the page and line. The other three
shards pass. On a three-spec branch, shard 4 has nothing to run.

```text
$ manni test procedures --shard 4/4 --no-progress
0 tests: 0 passed, 0 failed, 0 warnings, 0 skipped
exit 0
```

## Interface

### Config, before and after

No config changes. Doc Detective's options are arguments only, for the reason
in the problem section.

### Commands

```text
manni test procedures [paths...] [options] [Doc Detective options]
```

One option is added: `--out <path>`, a string, optional, with no default.
It writes Doc Detective's results file to `<path>`. `--help` says that any option manni doesn't know, and
everything after it, goes to Doc Detective as written. Its examples gain
`manni test procedures docs --shard 2/4`.

```sh
manni test procedures --shard 1/4                               # a quarter of the config's input
manni test procedures docs/ --shard 2/4                         # a quarter of docs/
manni test procedures -f github --progress --shard 3/4          # in CI
manni test procedures docs/ -- -c dd.json                       # an option name manni also uses
manni test procedures --out results/shard-1.json --shard 1/4    # keep the slice's results to merge
manni test procedures --collection site -c ci/manni.config.yaml -f json --allow-empty --no-progress --shard 4/4
```

What manni passes Doc Detective, for `docs/ --shard 2/4`:

```sh
doc-detective -i docs/ [-c <config>] -r json -o <file> --shard 2/4
```

### Messages

No new manni message. Doc Detective's refusals arrive through the existing
one.

| When | stderr | Exit |
|---|---|---|
| Doc Detective refuses a value, such as `--shard 5/4` | `manni: Doc Detective failed (exit 2):`, then its own `error: option '--shard <index/total>' argument '5/4' is invalid. Expected an index from 1 to 4.` | `2` |
| A mistyped manni option, such as `--colection` | `manni: Doc Detective failed (exit 2):`, then its own `error: unknown option '--colection'` | `2` |
| Doc Detective older than 5.14.0 | `manni: Doc Detective failed (exit 2):`, then its own `error: unknown option '--shard'` | `2` |

The usage-error ladder:

```console
$ manni test procedures docs/ --shard 5/4
manni: Doc Detective failed (exit 2):
manni: error: option '--shard <index/total>' argument '5/4' is invalid. Expected an index from 1 to 4.
manni: (add --help for usage)
$ manni test procedures docs/ --colection site
manni: Doc Detective failed (exit 2):
manni: error: unknown option '--colection'
manni: (add --help for usage)
$ manni test procedures --shard 2/4 docs/
manni: test procedures needs paths or a Doc Detective config. Pass paths, or add .doc-detective.json.
```

The last runs where no Doc Detective config exists. `docs/` follows
`--shard 2/4`, so it went to Doc Detective, and manni had no paths.

### Output shapes

No new fields. `-f json` prints Doc Detective's results object verbatim. A
sharded run's top-level `shard` object reaches stdout as Doc Detective wrote
it, and so does an empty shard's `specs: []`.

### Programmatic API

None. `src/test/` is not exported from `src/index.ts`.

## Known limits

- **Shards balance by count, not time.** Doc Detective deals specs
  round-robin, so a shard that draws the slow `fill` pages runs longest.
- **One shard's report is one shard's.** There is no combined summary line.
  The matrix's red or green is the combined verdict.
- **A mistyped manni option reaches Doc Detective.** `--colection site` isn't
  manni's, so Doc Detective gets it and refuses it, exit `2`. The message is
  Doc Detective's, after `Doc Detective failed (exit 2):`.
- **Paths come first.** A path after a Doc Detective option goes to Doc
  Detective, not to manni's input rules.

## Rejected

- **`DOC_DETECTIVE_CONFIG` or a `shard` key in `.doc-detective.json`.** Both
  reach the docs' nested runs, as the problem section says.
- **A manni `--shard` flag that checks the value.** This proposal's first
  version. The maintainer wants `manni test procedures` to hand the arguments
  it doesn't handle to Doc Detective as written. A flag per option copies Doc
  Detective's interface into manni. A typo caught by manni rather than by Doc
  Detective isn't worth that copy.
- **Passthrough only after `--`.** Every CI line would carry a separator, and
  an unknown option is already unambiguous. `--` stays for the option names
  manni also uses.
- **A `manni test merge` command.** Doc Detective's `merge` already joins
  shards and checks that none is missing. manni only has to keep the files.

## Verification

`npm run typecheck`, `npm run lint`, `npm test` and `npm run build` pass.

- `test/test/cli.test.ts` covers where the paths end: at the first option,
  with a bare `-` staying a path, and with no options at all.
- `test/test/procedures.test.ts` covers the arguments, appended last as
  written and absent when none are given. It covers the empty shard passing,
  and an empty unsharded run still refused.
- `test/test/cli.integration.test.ts` runs `--shard 2/2` through the built
  CLI against a one-spec fixture, an empty shard, exit `0`.

### Dogfood

With Doc Detective 5.14.0 on `PATH`, from the repository root:

```text
manni test procedures --shard 40/40 --no-progress -f json   # a slice of this repo's specs, exit by verdict
manni test procedures --shard 1/40 --no-progress -f json    # another slice; "shard" in the JSON
```

## Acceptance checklist

- [ ] `manni test procedures --help` has no `--shard` option. It says
      unknown options go to Doc Detective, with a `--shard 2/4` example.
- [ ] `docs/ --shard 2/4` reaches Doc Detective as `--shard 2/4`, last, and a
      run without Doc Detective options appends nothing.
- [ ] `docs/ --shard 5/4` exits `2` with `Doc Detective failed (exit 2):`
      and Doc Detective's own message.
- [ ] A shard with zero specs of a non-empty run exits `0`. A run with no
      specs still exits `2` without `--allow-empty`.
- [ ] `docs:check-cli` passes. The CLI reference and the test overview's CI
      section describe the passthrough, with `--shard` as the example.
- [ ] `.github/workflows/docs-as-tests.yml` runs four shards with
      `fail-fast: false`.
- [ ] `--out <path>` writes Doc Detective's results file, an empty shard's
      included, and a `merge` job runs `doc-detective merge` on the four.
- [ ] The dogfood runs above are in the pull request.
