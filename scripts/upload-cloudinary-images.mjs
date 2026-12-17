import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const dryRun = process.argv.includes("--dry-run");
const overwrite = process.argv.includes("--overwrite");
const codesArg = process.argv.find((arg) => arg.startsWith("--codes="));
const onlyCodes = codesArg
  ? new Set(codesArg.slice("--codes=".length).split(",").map((c) => c.trim().toUpperCase()).filter(Boolean))
  : null;

function loadEnvLocal() {
  const envPath = path.join(root, ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvLocal();

const cloudName = (
  process.env.CLOUDINARY_CLOUD_NAME ||
  process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ||
  ""
).trim();
const apiKey = (process.env.CLOUDINARY_API_KEY || "").trim();
const apiSecret = (
  process.env.CLOUDINARY_API_SECRET ||
  process.env["CLOUDINARY_API-SECRET"] ||
  ""
).trim();
const uploadPreset = (process.env.CLOUDINARY_UPLOAD_PRESET || "").trim();

const sourceDir = path.join(root, "public/images/final/destinations");
const aggregate = JSON.parse(
  fs.readFileSync(path.join(root, "src/data/visa/destinations.aggregate.json"), "utf8"),
);
const allCodes = Object.keys(aggregate).sort();
const codes = onlyCodes ? allCodes.filter((c) => onlyCodes.has(c)) : allCodes;

if (dryRun) {
  let found = 0;
  let missing = 0;
  for (const code of codes) {
    const file = path.join(sourceDir, `${code.toLowerCase()}.jpg`);
    if (fs.existsSync(file)) found++;
    else missing++;
  }
  console.log(
    `Dry run: ${found} destination images ready, ${missing} missing. CloudName=${cloudName ? "set" : "unset"}, mode=${uploadPreset ? "unsigned-preset" : "signed"}, apiKey=${apiKey ? "set" : "unset"}, apiSecret=${apiSecret ? "set" : "unset"}`,
  );
  process.exit(0);
}

if (!cloudName || (!uploadPreset && (!apiKey || !apiSecret))) {
  throw new Error(
    "Set CLOUDINARY_CLOUD_NAME and either CLOUDINARY_UPLOAD_PRESET (unsigned) or CLOUDINARY_API_KEY + CLOUDINARY_API_SECRET in .env.local",
  );
}

function signParams(params) {
  const toSign = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return crypto.createHash("sha1").update(`${toSign}${apiSecret}`).digest("hex");
}

async function uploadOne(code) {
  const lower = code.toLowerCase();
  const filePath = path.join(sourceDir, `${lower}.jpg`);
  if (!fs.existsSync(filePath)) {
    return { status: "missing", code: lower };
  }

  const form = new FormData();
  form.append("file", new Blob([fs.readFileSync(filePath)], { type: "image/jpeg" }), `${lower}.jpg`);
  form.append("folder", "destinations");
  form.append("public_id", lower);

  if (uploadPreset) {
    form.append("upload_preset", uploadPreset);
  } else {
    const timestamp = Math.floor(Date.now() / 1000);
    const paramsToSign = {
      folder: "destinations",
      overwrite: overwrite ? "true" : "false",
      public_id: lower,
      timestamp: String(timestamp),
    };
    const signature = signParams(paramsToSign);
    form.append("api_key", apiKey);
    form.append("timestamp", String(timestamp));
    form.append("overwrite", overwrite ? "true" : "false");
    form.append("signature", signature);
  }

  const res = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`, {
    method: "POST",
    body: form,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Upload failed for ${lower} (${res.status}): ${text}`);
  }
  const data = await res.json();
  return {
    status: data.existing ? "skipped" : "uploaded",
    code: lower,
    publicId: data.public_id,
    url: data.secure_url,
  };
}

const CONCURRENCY = 8;
let uploaded = 0;
let skipped = 0;
let missing = 0;
const manifest = {};

for (let i = 0; i < codes.length; i += CONCURRENCY) {
  const batch = codes.slice(i, i + CONCURRENCY);
  const results = await Promise.all(batch.map((code) => uploadOne(code)));
  for (const r of results) {
    if (r.status === "uploaded") {
      uploaded++;
      if (r.publicId) manifest[r.code] = r.publicId;
    } else if (r.status === "skipped") {
      skipped++;
      if (r.publicId) manifest[r.code] = r.publicId;
    } else {
      missing++;
    }
  }
  console.log(`Progress: ${Math.min(i + CONCURRENCY, codes.length)}/${codes.length} (uploaded=${uploaded}, skipped=${skipped})`);
}

const manifestPath = path.join(root, "src/data/cloudinary-destinations.json");
const existingManifest = fs.existsSync(manifestPath)
  ? JSON.parse(fs.readFileSync(manifestPath, "utf8"))
  : {};
const mergedManifest = { ...existingManifest, ...manifest };
const sortedManifest = Object.fromEntries(
  Object.entries(mergedManifest).sort(([a], [b]) => a.localeCompare(b)),
);
fs.writeFileSync(manifestPath, `${JSON.stringify(sortedManifest, null, 2)}\n`);
console.log(`Wrote ${Object.keys(sortedManifest).length} entries to src/data/cloudinary-destinations.json`);
console.log(`Cloudinary upload complete: ${uploaded} uploaded, ${skipped} existing, ${missing} missing`);
