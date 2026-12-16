## What changed

<!-- And why. If it fixes an issue, link it. -->

## Acceptance checklist

<!--
  The plan's acceptance checklist, as a task list. Each item is a checkable fact
  about the built result, and the CI review checks the diff against every one.
  In a stack, list only the items this PR delivers. Delete this section when the
  change had no plan.
-->

## Testing

<!-- The commands you ran and their result. Paste the output. -->

## Risk

<!--
  High: a path in .github/CODEOWNERS (CI, release, the Action, the plugin,
  published schemas, encryption, process spawning). Low: docs, proposals, media
  or tests only. Medium: everything else. Pick one, and say what could break.
-->

## How to revert

<!-- Usually "revert this PR". Say so if it isn't, as with a published schema. -->

## Checklist

- [ ] Commits follow [Conventional Commits](https://www.conventionalcommits.org/).
      commitlint gates this in CI, and the type drives the release:
      `fix:` → patch, `feat:` → minor, `feat!:` or a `BREAKING CHANGE:` footer → major.
- [ ] `npm run typecheck` passes.
- [ ] `npm test` passes. Run `npm run build` first if the CLI integration tests
      are affected. They run against `dist/`.
- [ ] Tests were written or adjusted first, and failed for the right reason
      before the fix made them pass.
- [ ] `npm run docs:check-cli` passes, if this touches the CLI surface.
- [ ] Docs updated, if this changes behaviour anyone reads about.
- [ ] Reviewed my own diff against `REVIEW.md` before opening this.

## For a `feat:` change: the demo video

Every feature ships with a short demo video. Aim for 20–45 seconds of terminal
session, captioned and suitable for posting. It is part of the change rather
than a nice-to-have. `fix:`, `refactor:`, `docs:`, and `chore:` do not need one.

- [ ] Video recorded, following `docs/content-strategy/design.md`.
- [ ] Written to `media/` (gitignored) and **attached to this PR**. Video and
      GIF binaries are never committed.
- [ ] Not applicable; this is not a `feat:`.
