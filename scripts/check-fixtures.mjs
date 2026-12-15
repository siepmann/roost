// Validates every file in /fixtures: shape, and that no personal identifiers slipped in.
// Run: npm run check:fixtures
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../fixtures/", import.meta.url));
const PRIVATE = [
  "deviceId",
  "alias",
  "groupId",
  "groupName",
  "placeId",
  "placeName",
  "homeId",
  "homeName",
  "macAddress",
  "serialNumber",
  "ssid",
  "ipAddress",
];
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
const TOKEN = /(Bearer\s+\S+|eyJ[\w-]{10,}|-----BEGIN)/;

const files = [];
const walk = (d) =>
  readdirSync(d).forEach((f) => {
    const p = join(d, f);
    statSync(p).isDirectory() ? walk(p) : f.endsWith(".json") && files.push(p);
  });
walk(root);

let bad = 0;
const fail = (f, msg) => {
  bad++;
  console.error(`✗ ${f.replace(root, "fixtures/")}: ${msg}`);
};
const keys = (v, out = []) => {
  if (Array.isArray(v)) v.forEach((x) => keys(x, out));
  else if (v && typeof v === "object")
    for (const [k, x] of Object.entries(v)) {
      out.push(k);
      keys(x, out);
    }
  return out;
};

for (const f of files) {
  const text = readFileSync(f, "utf8");
  let j;
  try {
    j = JSON.parse(text);
  } catch (e) {
    fail(f, `invalid JSON (${e.message})`);
    continue;
  }
  if (typeof j.deviceType !== "string" || !j.deviceType.startsWith("DEVICE_"))
    fail(f, '"deviceType" must be a string like DEVICE_WASHER');
  if (typeof j.source !== "string" || !j.source) fail(f, '"source" is required (how was this captured?)');
  if (j.state == null || typeof j.state !== "object") fail(f, '"state" is required');
  if (j.profile == null || typeof j.profile !== "object") fail(f, '"profile" is required');
  const leaked = keys(j).filter((k) => PRIVATE.includes(k));
  if (leaked.length) fail(f, `private keys present: ${[...new Set(leaked)].join(", ")}`);
  if (UUID.test(text)) fail(f, "contains something that looks like a UUID (device id?)");
  if (TOKEN.test(text)) fail(f, "contains something that looks like a token or key");
}

if (files.length === 0) {
  console.error("No fixtures found.");
  process.exit(1);
}
console.log(bad ? `\n${bad} problem(s) in ${files.length} fixture(s).` : `✓ ${files.length} fixture(s) OK`);
process.exit(bad ? 1 : 0);
