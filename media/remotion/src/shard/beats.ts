import captures from "./captures.json";
import { FPS, timeline, type Beat } from "../beats";

export { FPS };

// Typing speed for this video (design.md: 35-70 ms). Near the quick end,
// because five of the ten typed lines are 57 characters.
export const TYPING_MS = 36;

// Measured wall-clock latency, from media/capture-shard/latency.txt:
//   all      2.422 s
//   shard1   2.712 s
//   shard2   2.088 s
//   shard4   2.099 s
//   bad      1.024 s
// Almost all of it is Doc Detective starting up. The replay shortens the wait
// between Enter and the output, **all five by the same factor, 1/2**.
// design.md allows compressing static wait only, and requires the real
// elapsed time on screen: bash's own `time` output is in frame, unedited, for
// every run. Typing and output are 1x.
const COMPRESS = 2;
export const latency = {
  all: Math.round((2.422 / COMPRESS) * FPS), // 36 frames, 1.21 s
  shard1: Math.round((2.712 / COMPRESS) * FPS), // 41 frames, 1.36 s
  shard2: Math.round((2.088 / COMPRESS) * FPS), // 31 frames, 1.04 s
  shard4: Math.round((2.099 / COMPRESS) * FPS), // 31 frames, 1.05 s
  bad: Math.round((1.024 / COMPRESS) * FPS), // 15 frames, 0.51 s
  ls: 2,
  echo: 1,
};

// manni's own `--no-progress` first, Doc Detective's `--shard` last: manni
// passes any option it doesn't know through to Doc Detective as written.
const run = (shard?: string) =>
  `time manni test procedures docs/ --no-progress${shard ? ` --shard ${shard}` : ""}`;

export const beats: Beat[] = [
  {
    title: "One job, every page",
    caption: "Three pages, one test each. One job runs all three in turn.",
    highlight: ["3 tests"],
    commands: [
      { typed: "ls docs/", output: captures["ls docs/"], latencyFrames: latency.ls, holdFrames: 1.0 * FPS },
      { typed: run(), output: captures.all, latencyFrames: latency.all, holdFrames: 2.8 * FPS },
    ],
  },
  {
    title: "Doc Detective's --shard",
    caption: "manni passes --shard to Doc Detective as typed. Slice 1 of 2: two tests, exit 0.",
    highlight: ["2 tests"],
    commands: [
      { typed: run("1/2"), output: captures.shard1, latencyFrames: latency.shard1, holdFrames: 2.4 * FPS },
      { typed: "echo $?", output: `${captures.exits.shard1}\n`, latencyFrames: latency.echo, holdFrames: 2.0 * FPS },
    ],
  },
  {
    title: "Shard 2 of 2",
    caption: "--shard 2/2 runs the one left. Each CI job reports and exits on its own slice.",
    highlight: ["1 test:"],
    commands: [
      { typed: run("2/2"), output: captures.shard2, latencyFrames: latency.shard2, holdFrames: 2.4 * FPS },
      { typed: "echo $?", output: `${captures.exits.shard2}\n`, latencyFrames: latency.echo, holdFrames: 2.2 * FPS },
    ],
  },
  {
    title: "Doc Detective checks it",
    caption: "An empty shard passes, exit 0. Doc Detective itself refuses 5/4, exit 2.",
    highlight: ["0 tests", "'5/4'"],
    commands: [
      { typed: run("4/4"), output: captures.shard4, latencyFrames: latency.shard4, holdFrames: 1.2 * FPS },
      { typed: "echo $?", output: `${captures.exits.shard4}\n`, latencyFrames: latency.echo, holdFrames: 1.2 * FPS },
      { typed: run("5/4"), output: captures.bad, latencyFrames: latency.bad, holdFrames: 2.0 * FPS },
      { typed: "echo $?", output: `${captures.exits.bad}\n`, latencyFrames: latency.echo, holdFrames: 2.8 * FPS },
    ],
  },
];

export const beatDurations = beats.map((b) => timeline(b, TYPING_MS).duration);
export const totalFrames = beatDurations.reduce((a, b) => a + b, 0);
