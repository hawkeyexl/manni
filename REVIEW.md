# Review guidance

Rules for anyone reviewing a manni pull request, automated or human. Conventions live in [CLAUDE.md](CLAUDE.md) and the nearest `CLAUDE.md` under `src/`. This file says what matters and how to report it.

## What failure looks like here

| Area | It's broken when |
|---|---|
| Validation, checks, gates (`src/*/core/**`, `src/*/commands/**`) | It reports success on something it didn't check: a swallowed error, an empty input, a skipped file. |
| Exit codes (`src/shared/run.ts`, every `cli.ts`) | `0`, `1` and `2` no longer mean ok, findings, and an operational error. |
| Extractors and writers (`src/meta/extractors/**`, `fill`, `cite`, `graph fill`) | A write changes bytes it wasn't asked to change, loses a concurrent write, or lands where the read doesn't look. Or a finding points at the wrong line. |
| Citations and derived metadata (`src/cite/**`, `src/meta/core/derive/**`) | A pin or a date depends on clone depth, merge strategy or time zone. |
| Published schemas (`src/meta/schemas/**`, `docs/public/schemas/**`) | The bytes behind a published version change. |
| CLI surface | Commands that should behave alike don't. Or the reference page, `--help` and the code disagree. |
| Public API (`src/index.ts`) and JSON output | A field or export changes shape without a breaking-change commit. |
| Cross-platform | It works only on Linux. Check path separators, `npx.cmd`, CRLF and file locks. |
| Action, hooks (`action.yml`, `plugin/**`, `.pre-commit-hooks.yaml`) | It runs a different manni from the one the project installed, or needs something the user's machine lacks. |
| Release (`.releaserc.json`, `scripts/release-*`, `release.yml`) | A publish can skip the full test matrix or copy a stale version. |
| Tests | One passes by coincidence, through a fake unlike the real shape, a stale `dist/`, timing, or the network. |
| Docs, proposals | A claim the code doesn't back. Or an old proposal edited beyond its `Status:` line. |

Also flag a regular expression that can backtrack badly on document text, and an unsound cast on parsed input.

## Skip

Don't review the content of these. Only check that they were regenerated when their source changed.

- `package-lock.json`, `docs/package-lock.json`, `media/remotion/package-lock.json`
- `CHANGELOG.md`, which semantic-release writes
- `.vale/styles/Terms/**`, which `manni term write` generates
- `test/lint/fixtures/tgdp/**` and `templates/lint/tgdp/**`, which are vendored
- `media/remotion/**`, beyond a committed secret or binary

Don't raise:

- Style, formatting, a missing trailing newline, or micro-performance.
- Anything Vale, ESLint or `tsc` already reports in CI.
- A choice that a comment or proposal explains, unless you show it's wrong.
- A risk that [SECURITY.md](SECURITY.md) lists as accepted.

## Findings

- Tag every finding with one of:
  - **Important** is a bug this PR introduces or makes worse. Fix it, or resolve it with a reason.
  - **Nit** is minor and optional. Post at most 3 per review and drop the rest.
  - **Pre-existing** is a real bug the PR didn't introduce. It doesn't block.
- Cite `file:line` evidence: the line that's wrong, and the line or behavior that proves it. Don't guess from a name.
- Report the class of bug once, and list every place it occurs in the diff.
- For a bug fix, check that it fixes the root cause in the shared code path, not one caller's symptom.
- Don't repeat an earlier finding. On a later round, review only what changed since the last reviewed commit.
- From round 4, post only new **Important** findings and ask the author to reconsider the approach.
- The security review tags its findings **Security**. Treat them like **Important**.

## Summary format

Open with the count, for example "2 Important, 1 Nit, 0 Pre-existing". Then give one line per finding, with its `file:line` link. If an earlier **Important** thread is still unresolved, add it to the count and link it. If nothing needs fixing, say "Nothing to fix" and stop. Skip the praise and the recap of the diff.
