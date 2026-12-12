#!/usr/bin/env bash
# test-shard-1x1: capture every real byte the video replays.
# Run from the repo root after `npm run build`, with Doc Detective 5.14.0 or
# later on PATH:
#   bash media/capture-shard/capture.sh
#
# The demo repository is media/scratch-shard/ (gitignored). It holds three
# pages, each a byte-for-byte copy of test/test/fixtures/pass.md, so every page
# on screen is the page the test suite runs.
#
# `--no-progress` is typed in the video, not hidden. On a terminal,
# `manni test procedures` streams Doc Detective's own log to stderr, and that
# log is thousands of lines. `--no-progress` is what a person types to get the
# report alone, so it is what the frame shows.
#
# `--shard` is Doc Detective's option, not manni's. manni passes any option it
# doesn't know through to Doc Detective as written, so every typed line puts
# manni's own `--no-progress` first and Doc Detective's `--shard` last. The
# `5/4` run shows Doc Detective, not manni, refusing the value.
#
# Every run is captured under bash's `time`, and its `real` line is in frame,
# unedited, because the composition shortens the wait.
set -euo pipefail
cd "$(dirname "$0")/../.."
REPO="$(pwd)"
C="$REPO/media/capture-shard"
DEMO="$REPO/media/scratch-shard"

rm -rf "$DEMO"
mkdir -p "$DEMO/docs"
for p in install configure deploy; do cp test/test/fixtures/pass.md "$DEMO/docs/$p.md"; done
cd "$DEMO"

# T is `manni` as typed in the video: the built CLI, told stdout/stderr are a
# TTY, so the colour a terminal receives is the colour the capture holds.
T=(node -r "$REPO/media/capture/tty.cjs" "$REPO/dist/cli.js")

: > "$C/latency.txt"
run() { # name, then the command; `time` output is part of the capture
  local name=$1; shift
  local rc=0
  { time "$@" ; } > "$C/$name.ans" 2>&1 || rc=$?
  echo "$rc" > "$C/$name.exit"
  echo "$name exit $rc $(grep -a '^real' "$C/$name.ans" | tr '\t' ' ')" >> "$C/latency.txt"
}

ls docs/ > "$C/ls-docs.txt"
run all "${T[@]}" test procedures docs/ --no-progress
run shard1 "${T[@]}" test procedures docs/ --no-progress --shard 1/2
run shard2 "${T[@]}" test procedures docs/ --no-progress --shard 2/2
run shard4 "${T[@]}" test procedures docs/ --no-progress --shard 4/4
run bad "${T[@]}" test procedures docs/ --no-progress --shard 5/4
cat "$C/latency.txt"
