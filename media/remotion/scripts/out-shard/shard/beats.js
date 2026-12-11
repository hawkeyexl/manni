"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.totalFrames = exports.beatDurations = exports.beats = exports.latency = exports.TYPING_MS = exports.FPS = void 0;
const captures_json_1 = __importDefault(require("./captures.json"));
const beats_1 = require("../beats");
Object.defineProperty(exports, "FPS", { enumerable: true, get: function () { return beats_1.FPS; } });
// Typing speed for this video (design.md: 35-70 ms). Near the quick end,
// because five of the ten typed lines are 57 characters.
exports.TYPING_MS = 36;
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
exports.latency = {
    all: Math.round((6.763 / COMPRESS) * beats_1.FPS), // 51 frames, 1.69 s
    shard1: Math.round((5.2 / COMPRESS) * beats_1.FPS), // 39 frames, 1.30 s
    shard2: Math.round((4.896 / COMPRESS) * beats_1.FPS), // 37 frames, 1.22 s
    shard4: Math.round((4.029 / COMPRESS) * beats_1.FPS), // 30 frames, 1.01 s
    bad: Math.round((1.04 / COMPRESS) * beats_1.FPS), // 8 frames, 0.26 s
    ls: 2,
    echo: 1,
};
const run = (shard) => `time manni test procedures docs/${shard ? ` --shard ${shard}` : ""} --no-progress`;
exports.beats = [
    {
        title: "One job, every page",
        caption: "Three pages, one test each. Without --shard, one job runs all three in turn.",
        highlight: ["3 tests"],
        commands: [
            { typed: "ls docs/", output: captures_json_1.default["ls docs/"], latencyFrames: exports.latency.ls, holdFrames: 1.0 * beats_1.FPS },
            { typed: run(), output: captures_json_1.default.all, latencyFrames: exports.latency.all, holdFrames: 2.8 * beats_1.FPS },
        ],
    },
    {
        title: "Shard 1 of 2",
        caption: "--shard 1/2 runs one slice of the specs: two of the three tests. Exit 0.",
        highlight: ["2 tests"],
        commands: [
            { typed: run("1/2"), output: captures_json_1.default.shard1, latencyFrames: exports.latency.shard1, holdFrames: 2.4 * beats_1.FPS },
            { typed: "echo $?", output: `${captures_json_1.default.exits.shard1}\n`, latencyFrames: exports.latency.echo, holdFrames: 2.0 * beats_1.FPS },
        ],
    },
    {
        title: "Shard 2 of 2",
        caption: "--shard 2/2 runs the one left. Each CI job reports and exits on its own slice.",
        highlight: ["1 test:"],
        commands: [
            { typed: run("2/2"), output: captures_json_1.default.shard2, latencyFrames: exports.latency.shard2, holdFrames: 2.4 * beats_1.FPS },
            { typed: "echo $?", output: `${captures_json_1.default.exits.shard2}\n`, latencyFrames: exports.latency.echo, holdFrames: 2.2 * beats_1.FPS },
        ],
    },
    {
        title: "More shards than specs",
        caption: "A shard with no specs passes, exit 0. A bad value is a usage error, exit 2.",
        highlight: ["0 tests", 'got "5/4"'],
        commands: [
            { typed: run("4/4"), output: captures_json_1.default.shard4, latencyFrames: exports.latency.shard4, holdFrames: 1.2 * beats_1.FPS },
            { typed: "echo $?", output: `${captures_json_1.default.exits.shard4}\n`, latencyFrames: exports.latency.echo, holdFrames: 1.2 * beats_1.FPS },
            { typed: run("5/4"), output: captures_json_1.default.bad, latencyFrames: exports.latency.bad, holdFrames: 2.0 * beats_1.FPS },
            { typed: "echo $?", output: `${captures_json_1.default.exits.bad}\n`, latencyFrames: exports.latency.echo, holdFrames: 2.8 * beats_1.FPS },
        ],
    },
];
exports.beatDurations = exports.beats.map((b) => (0, beats_1.timeline)(b, exports.TYPING_MS).duration);
exports.totalFrames = exports.beatDurations.reduce((a, b) => a + b, 0);
