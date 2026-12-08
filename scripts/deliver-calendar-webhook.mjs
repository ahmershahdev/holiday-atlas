import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { parseArgs } from "node:util";
import { readJson, releasePath } from "./calendar-data.mjs";

const { values, positionals } = parseArgs({ allowPositionals: true, options: { root: { type: "string", default: "." } } });
assert.ok(positionals.length <= 1, "Pass one release ID or omit it for the latest release");
const endpoint = URL.parse(process.env.ATLAS_WEBHOOK_URL ?? "");
const local = endpoint && ["localhost", "127.0.0.1", "[::1]"].includes(endpoint.hostname);
assert.ok(endpoint && !endpoint.username && !endpoint.password && (endpoint.protocol === "https:" || (local && endpoint.protocol === "http:")), "Set ATLAS_WEBHOOK_URL to an HTTPS endpoint or a loopback test endpoint");
const secret = process.env.ATLAS_WEBHOOK_SECRET;
assert.ok(secret && Buffer.byteLength(secret) >= 32, "Set ATLAS_WEBHOOK_SECRET to at least 32 bytes");

const releases = await readJson(values.root, releasePath);
const release = positionals.length ? releases.find(({ id }) => id === positionals[0]) : releases.at(-1);
assert.ok(release, "Unknown release ID");
if (!release.changes.length) {
  console.log(`Release ${release.id} has no calendar event changes.`);
} else {
  const delivery = `${release.id}-${release.digest}`;
  const timestamp = String(Math.floor(Date.now() / 1000));
  const payload = JSON.stringify({ event: "calendar.release", release });
  const signature = createHmac("sha256", secret).update(`${timestamp}.${payload}`).digest("hex");
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Atlas-Delivery": delivery,
      "X-Atlas-Timestamp": timestamp,
      "X-Atlas-Signature": `sha256=${signature}`,
    },
    body: payload,
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(`Webhook delivery for ${release.id} returned HTTP ${response.status}`);
  console.log(`Delivered calendar release ${release.id} (HTTP ${response.status}).`);
}
