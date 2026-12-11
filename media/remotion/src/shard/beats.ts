import captures from "./captures.json";
import { FPS, timeline, type Beat } from "../beats";

export { FPS };

// Typing speed for this video (design.md: 35-70 ms). Near the quick end,
// because five of the ten typed lines are 57 characters.
export const TYPING_MS = 36;

// Measured wall-clock latency, from media/capture-shard/latency.txt:
//   all      6.763 s
//   shard1   5.200 s
//   shard2   4.896 s
//   shard4   4.029 s
//   bad      1.040 s
// Almost all of it is Doc Detective starting up. The replay shortens the wait
// between Enter and the output, **all five by the same factor, 1/4**.
// design.md allows compressing static wait only, and requires the real
// elapsed time on screen: bash's own `time` output is in frame, unedited, for
// every run. Typing and output are 1x.
const COMPRESS = 4;
export const latency = {
  all: Math.round((6.763 / COMPRESS) * FPS), // 51 frames, 1.69 s
  shard1: Math.round((5.2 / COMPRESS) * FPS), // 39 frames, 1.30 s
  shard2: Math.round((4.896 / COMPRESS) * FPS), // 37 frames, 1.22 s
  shard4: Math.round((4.029 / COMPRESS) * FPS), // 30 frames, 1.01 s
  bad: Math.round((1.04 / COMPRESS) * FPS), // 8 frames, 0.26 s
  ls: 2,
  echo: 1,
};

const run = (shard?: string) =>
  `time manni test procedures docs/${shard ? ` --shard ${shard}` : ""} --no-progress`;

export const beats: Beat[] = [
  {
    title: "One job, every page",
    caption: "Three pages, one test each. Without --shard, one job runs all three in turn.",
    highlight: ["3 tests"],
    commands: [
      { typed: "ls docs/", output: captures["ls docs/"], latencyFrames: latency.ls, holdFrames: 1.0 * FPS },
      { typed: run(), output: captures.all, latencyFrames: latency.all, holdFrames: 2.8 * FPS },
    ],
  },
  {
    title: "Shard 1 of 2",
    caption: "--shard 1/2 runs one slice of the specs: two of the three tests. Exit 0.",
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
    title: "More shards than specs",
    caption: "A shard with no specs passes, exit 0. A bad value is a usage error, exit 2.",
    highlight: ["0 tests", 'got "5/4"'],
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
