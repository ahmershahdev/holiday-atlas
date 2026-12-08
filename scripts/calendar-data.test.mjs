import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHmac } from "node:crypto";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { once } from "node:events";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { promisify } from "node:util";
import { compareData, loadCalendarData, readJson, releasePath } from "./calendar-data.mjs";

const run = promisify(execFile);

test("candidate diff tracks changed names and catches lost country-year coverage", async (context) => {
  const workspace = await mkdtemp(join(tmpdir(), "atlas-candidate-"));
  const candidate = join(workspace, ".cache", "calendar-candidate");
  context.after(() => rm(workspace, { recursive: true, force: true }));
  await mkdir(join(workspace, "app"), { recursive: true });
  for (const file of ["holiday-index.json", "supplemental-calendars.json", "calendar-references.json"]) {
    await cp(join("app", file), join(workspace, "app", file));
  }
  await cp("data", join(workspace, "data"), { recursive: true });
  await cp("public/holidays", join(workspace, "public", "holidays"), { recursive: true });
  await cp(join(workspace, "app"), join(candidate, "app"), { recursive: true });
  await cp("public/holidays", join(candidate, "public", "holidays"), { recursive: true });
  const base = await loadCalendarData(".");
  assert.equal(compareData(base, await loadCalendarData(candidate)).changes.length, 0);

  const file = join(candidate, "public", "holidays", "2026.json");
  const snapshot = JSON.parse(await readFile(file, "utf8"));
  for (const date of Object.values(snapshot)) delete date.PK;
  snapshot["2026-12-25"].US = ["Christmas Day (review fixture)"];
  await writeFile(file, JSON.stringify(snapshot));
  const report = compareData(base, await loadCalendarData(candidate));
  assert.deepEqual(report.lostCoverage, ["country:PK/2026"]);
  assert.ok(report.changes.some(({ calendar, date, after }) => calendar === "country:US" && date === "2026-12-25" && after[0].name.endsWith("(review fixture)")));
  const review = resolve("scripts/review-calendar-data.mjs");
  await assert.rejects(run(process.execPath, [review, "--candidate", "--release", "2026-12-08-test"], { cwd: workspace }), /Review lost coverage/);

  snapshot["2026-02-30"] = { PK: ["Impossible date"] };
  await writeFile(file, JSON.stringify(snapshot));
  await assert.rejects(loadCalendarData(candidate), /Invalid snapshot date 2026-02-30/);
});

test("webhook delivers the release with a verifiable signature and stable delivery ID", async (context) => {
  const secret = "fixture-only-key-with-more-than-32-bytes";
  const deliveries = [];
  const server = createServer(async (request, response) => {
    let body = "";
    for await (const chunk of request) body += chunk;
    deliveries.push({ headers: request.headers, body });
    response.writeHead(204).end();
  }).listen(0, "127.0.0.1");
  context.after(() => server.close());
  await once(server, "listening");
  const env = { ...process.env, ATLAS_WEBHOOK_URL: `http://127.0.0.1:${server.address().port}/calendar`, ATLAS_WEBHOOK_SECRET: secret };
  const releases = await readJson(".", releasePath);
  const release = releases.findLast(({ changes }) => changes.length);
  assert.ok(release);
  for (let attempt = 0; attempt < 2; attempt++) {
    await run(process.execPath, ["scripts/deliver-calendar-webhook.mjs", release.id], { env });
  }
  assert.equal(deliveries.length, 2);
  for (const { headers, body } of deliveries) {
    const expected = createHmac("sha256", secret).update(`${headers["x-atlas-timestamp"]}.${body}`).digest("hex");
    assert.equal(headers["x-atlas-signature"], `sha256=${expected}`);
    assert.equal(headers["x-atlas-delivery"], `${release.id}-${release.digest}`);
    assert.deepEqual(JSON.parse(body), { event: "calendar.release", release });
  }
});
