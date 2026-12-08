import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { compareData, loadCalendarData, readJson, releasePath } from "./calendar-data.mjs";

const { values } = parseArgs({ options: {
  root: { type: "string", default: "." },
  baseline: { type: "string" },
  candidate: { type: "string" },
  report: { type: "string" },
  release: { type: "string" },
  "allow-coverage-loss": { type: "boolean" },
} });
const root = resolve(values.root);
const published = await loadCalendarData(root);
const releases = await readJson(root, releasePath);
assert.equal(releases.at(-1)?.digest, published.digest, "Calendar data differs from the latest reviewed release");

if (!values.candidate) {
  assert.ok(!values.release && !values.report, "Provide --candidate to prepare a report or release");
  if (values.baseline) {
    const base = await loadCalendarData(values.baseline);
    const baseHistory = await readJson(values.baseline, releasePath);
    assert.equal(baseHistory.at(-1)?.digest, base.digest, "The previous release does not match its snapshots");
    const report = compareData(base, published);
    if (report.baseline === report.candidate) {
      assert.deepEqual(releases, baseHistory, "Release history changed without a calendar data change");
    } else {
      assert.equal(releases.length, baseHistory.length + 1, "Publish one calendar data release per pull request");
      assert.deepEqual(releases.slice(0, -1), baseHistory, "Published release history must stay intact");
      assert.deepEqual(releases.at(-1).changes, report.changes, "Release changes do not match the snapshot diff");
    }
  }
  console.log(`Reviewed data verified for ${published.coverage.size} calendar-years.`);
} else {
  assert.ok(!values.baseline, "--baseline is for validating an already prepared release");
  const candidateRoot = resolve(values.candidate);
  assert.notEqual(candidateRoot, root, "Generate a candidate in a separate directory");
  const candidate = await loadCalendarData(candidateRoot);
  const report = compareData(published, candidate);
  console.log(`${report.changes.length} date changes, ${report.addedCoverage.length} covered calendar-years added, ${report.lostCoverage.length} lost.`);
  if (values.report) {
    await mkdir(dirname(values.report), { recursive: true });
    await writeFile(values.report, JSON.stringify(report, null, 2) + "\n", "utf8");
  }
  if (values.release) {
    assert.match(values.release, /^\d{4}-\d{2}-\d{2}(?:-[a-z0-9]+)?$/);
    assert.ok(!releases.some(({ id }) => id === values.release), "Release ID already exists");
    assert.notEqual(report.baseline, report.candidate, "The candidate matches published data");
    assert.ok(values["allow-coverage-loss"] || !report.lostCoverage.length, `Review lost coverage: ${report.lostCoverage.join(", ")}`);
    const path = join(candidateRoot, releasePath);
    await mkdir(dirname(path), { recursive: true });
    const prepared = { id: values.release, digest: candidate.digest, publishedAt: new Date().toISOString(), changes: report.changes };
    await writeFile(path, JSON.stringify([...releases, prepared], null, 2) + "\n", "utf8");
    console.log(`Prepared ${values.release} in the candidate directory. Include its data and release history in the review PR.`);
  }
}
