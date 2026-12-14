import { test } from "node:test";
import assert from "node:assert/strict";
import { extractReport } from "../src/lib/featuredReport.ts";

test("uses the README's words and comparable columns only", () => {
  const study = extractReport(`# Project
## Problem
The collections need an index.
## Architecture
1. **Read**: Collect each source.
2. **Index**: Group by location.
## Results
| Model | Accuracy | Latency | Cost | Throughput |
| --- | --- | --- | --- | --- |
| Reference | 82.50% | 13ms | n/a | 10 |
| Candidate | 91% | 1s | 2 | 0 |
`, "Search the archive");
  assert.equal(study.problem, "The collections need an index.");
  assert.equal(study.step2, "Index");
  assert.equal(study.plot0, "Accuracy (%)");
  assert.equal(study.value0_0, "82.50");
  assert.equal(study.plot1, "Throughput");
  assert.equal(study.value1_1, "0");
  assert.equal(study.plot2, undefined);
  assert.equal(study.contribution, undefined);
});

test("ignores examples and unrelated metrics", () => {
  const study = extractReport(`# Project
## Setup
### Results
| Method | Score |
| --- | --- |
| A | 100 |
| B | 200 |
## Results
| Metric | Score |
| --- | --- |
| Recall | 0.5 |
| Seconds | 2 |
`, "Demo");
  assert.deepEqual(study, { headline: "Demo" });
});
