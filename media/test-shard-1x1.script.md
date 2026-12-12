# Demo beat sheet for `manni test procedures` passing Doc Detective's `--shard` through

- **Type:** feature demo, terminal session. No narration; captions only
  (LinkedIn autoplays muted).
- **Audience:** CI engineers whose docs-as-tests job has grown longer than a
  pull request should wait, and the docs engineers who own those tests.
  Phone-sized, muted.
- **Target:** 43 s, four beats, one caption each.
- **Objective:** Show that manni passes Doc Detective's own options through,
  as typed, with sharding as the example. `--shard <index>/<total>` isn't a
  manni option, so it goes to Doc Detective, which splits the docs' procedure
  tests into slices. Each slice runs, reports and exits on its own, so a CI
  matrix job can run one. A shard that gets no specs passes. Doc Detective,
  not manni, refuses a bad value, exit 2.
- **Assets:** `media/test-shard-1x1.mp4` (not committed), `.gif`,
  `.thumb.png`, `.vtt`, `.transcript.txt`, `.post.txt`, this file,
  `media/capture-shard/`, and `media/remotion/src/shard/`.
- **Look:** `docs/content-strategy/design.md`. 1080×1080, 30 fps, title band
  112 px with `n / 4` counter, caption band 86 px, accent `#58a6ff` blue. The
  report has no colour of its own here: every run passes, and a passing run
  prints only its summary line.
- **Material:** `test/test/fixtures/pass.md`, copied byte for byte into
  `media/scratch-shard/docs/` (gitignored) as `install.md`, `configure.md` and
  `deploy.md`. Each page carries one inline test that runs `echo hello`.
  Everything shown is real execution of the built `dist/cli.js` with Doc
  Detective 5.14.0 on `PATH`.

| # | Time | Title band | Caption band | Typed | On screen |
|---|---|---|---|---|---|
| 1 | 0:00–0:08 | One job, every page | Three pages, one test each. One job runs all three in turn. | `ls docs/`, `time manni test procedures docs/ --no-progress` | three pages; `3 tests: 3 passed, …`; `real 0m2.422s` |
| 2 | 0:08–0:18 | Doc Detective's --shard | manni passes --shard to Doc Detective as typed. Slice 1 of 2: two tests, exit 0. | `time manni test procedures docs/ --no-progress --shard 1/2`, `echo $?` | `2 tests: 2 passed, …`; `real 0m2.712s`; `0` |
| 3 | 0:18–0:27 | Shard 2 of 2 | --shard 2/2 runs the one left. Each CI job reports and exits on its own slice. | `time manni test procedures docs/ --no-progress --shard 2/2`, `echo $?` | `1 test: 1 passed, …`; `real 0m2.088s`; `0` |
| 4 | 0:27–0:43 | Doc Detective checks it | An empty shard passes, exit 0. Doc Detective itself refuses 5/4, exit 2. | `--shard 4/4`, `echo $?`, `--shard 5/4`, `echo $?` | `0 tests: 0 passed, …`; `0`; `Doc Detective failed (exit 2):` and Doc Detective's own `argument '5/4' is invalid` line; `2` |

## Why this story

The feature is a passthrough. manni has no `--shard` of its own, and hands
Doc Detective any option it doesn't know, as typed. Sharding is the example.
It is the option a CI engineer reaches for first, and a split is easy to show,
the whole and then its parts. Three tests run in one job. Then two and one
run in two jobs, which add back up to three. Every typed line puts manni's own
`--no-progress` first and Doc Detective's `--shard` last, so the order on
screen is the order the reference describes. Beat 2's caption carries the
passthrough. Beat 3's carries the CI point. A matrix of shard jobs is where the
option is used, and the frame can't show a matrix. Beat 4 covers the two edges
a person setting up a matrix meets. More shards than specs must not fail the
job. A typo in the value fails, and the message is Doc Detective's own, after
manni's `Doc Detective failed (exit 2):`. That is the passthrough's proof:
manni didn't check the value, Doc Detective did.

## What the video does not claim

- **No speed claim.** With three one-step pages, each run is mostly Doc
  Detective starting, so two shards together take longer than one full run
  (`capture-shard/latency.txt`). The proposal's speed-up comes from about 100
  specs on four runners, which this demo doesn't film. The captions say what a
  shard runs, not how fast; the `real` lines are left in frame as captured.
- **Which page lands in which shard isn't shown.** A passing pretty report
  prints only its summary line, so the frame shows counts: 3, then 2 and 1.

## Capture notes

- **`--no-progress` is typed, not hidden.** On a terminal,
  `manni test procedures` streams Doc Detective's own log to stderr by
  default. `--no-progress` is what a person types to get the report alone, so
  it is what the frame shows. With it, the empty shard prints its summary line
  and nothing else.
- **The wait is compressed, and the real time is on screen.** The runs take
  2.4, 2.7, 2.1, 2.1 and 1.0 s (`capture-shard/latency.txt`). The replay
  shortens all five waits by the same factor, 1/2. Typing and output are 1×.
  bash's own `time` output is in frame, unedited, for every run. The `user`
  lines near zero are what Git Bash on Windows reports for a native child
  process; they are left as captured.
- **Timings vary run to run.** The first capture of this cut took 2.6 s for
  the full run, and an earlier cut's cold capture took 15.9 s. The committed
  capture is a warm rerun, and the numbers on screen are that rerun's.
- **Font size is derived, not chosen** (`node capture-shard/cols.mjs 28`). The
  longest line is Doc Detective's error at 102 characters, which breaks at a
  space. The lines that must not break are the typed commands, 61 characters
  with the prompt. 28 px gives 61 columns, so every command stays on one row,
  checked in rendered stills. 29 px gives 59 and pushes `--shard 1/2` onto a
  row of its own.
- **Ligatures off.** JetBrains Mono would draw the `--` of every flag as a
  glyph no terminal prints.
- `manni` is `node -r media/capture/tty.cjs dist/cli.js`, which only tells the
  CLI that stdout and stderr are a terminal, so colour is emitted. Staged
  input, real output.

## How to rebuild it

```bash
# from the repo root, with doc-detective 5.14.0 or later on PATH
npm run build
bash media/capture-shard/capture.sh         # stages media/scratch-shard, captures every byte
cd media && node capture-shard/cols.mjs 28  # re-derive the font size

cd remotion
npm ci
node scripts/captures-shard.mjs             # captures -> src/shard/captures.json
npx remotion render TestShardDemo ../test-shard-1x1.mp4
npx remotion still TestShardDemo ../test-shard-1x1.thumb.png --frame=530

# timings for the sidecars come from the same beats the composition uses.
# TypeScript 7 drops `--moduleResolution node`, and refuses a file list next
# to tsconfig.json without --ignoreConfig.
npx tsc --ignoreConfig src/shard/beats.ts src/beats.ts --outDir scripts/out-shard \
  --module node16 --moduleResolution node16 --target ES2022 \
  --resolveJsonModule --esModuleInterop --skipLibCheck
cd scripts && node vtt-shard.cjs && node transcript-shard.cjs

# GIF, for hosts that will not take an MP4
cd ../.. && ffmpeg -i test-shard-1x1.mp4 -vf "fps=12,scale=540:540:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle" test-shard-1x1.gif
```

Thumbnail (`.thumb.png`): frame 530, the end of beat 2, with
`--shard 1/2` typed after manni's own option, and `2 tests` marked above `0`.
The split is the hook, and the caption names the passthrough.

## Suggested LinkedIn caption

In `test-shard-1x1.post.txt`. Do not post; hand over.
