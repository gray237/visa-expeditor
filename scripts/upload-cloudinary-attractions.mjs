import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const dryRun = process.argv.includes("--dry-run");
const overwrite = process.argv.includes("--overwrite");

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
    if (!process.env[key]) process.env[key] = val;
  }
}
loadEnvLocal();

const cloudName = (process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "").trim();
const apiKey = (process.env.CLOUDINARY_API_KEY || "").trim();
const apiSecret = (process.env.CLOUDINARY_API_SECRET || process.env["CLOUDINARY_API-SECRET"] || "").trim();
const uploadPreset = (process.env.CLOUDINARY_UPLOAD_PRESET || "").trim();

const sourceDir = path.join(root, "public/images/final/attractions");
const files = fs.existsSync(sourceDir) ? fs.readdirSync(sourceDir).filter((f) => f.endsWith(".jpg")).sort() : [];

if (dryRun) { console.log(`Dry run: ${files.length} attraction images. cloud=${cloudName ? "set":"unset"} preset=${uploadPreset?"set":"unset"}`); process.exit(0); }
if (!cloudName || (!uploadPreset && (!apiKey || !apiSecret))) throw new Error("Set CLOUDINARY_CLOUD_NAME and preset or API key/secret in .env.local");

function signParams(params) {
  const toSign = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join("&");
  return crypto.createHash("sha1").update(`${toSign}${apiSecret}`).digest("hex");
}

async function uploadOne(fileName) {
  const publicId = fileName.replace(/\.jpg$/i, "");
  const filePath = path.join(sourceDir, fileName);
  const form = new FormData();
  form.append("file", new Blob([fs.readFileSync(filePath)], { type: "image/jpeg" }), fileName);
  form.append("folder", "attractions");
  form.append("public_id", publicId);
  if (uploadPreset) {
    form.append("upload_preset", uploadPreset);
  } else {
    const timestamp = Math.floor(Date.now() / 1000);
    const paramsToSign = { folder: "attractions", overwrite: overwrite ? "true" : "false", public_id: publicId, timestamp: String(timestamp) };
    form.append("api_key", apiKey);
    form.append("timestamp", String(timestamp));
    form.append("overwrite", overwrite ? "true" : "false");
    form.append("signature", signParams(paramsToSign));
  }
  const res = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`, { method: "POST", body: form });
  if (!res.ok) throw new Error(`Upload failed ${publicId} (${res.status}): ${await res.text()}`);
  const data = await res.json();
  return { publicId, cloudId: data.public_id, status: data.existing ? "skipped" : "uploaded" };
}

const CONCURRENCY = 6;
const manifest = {};
let uploaded = 0, skipped = 0;
for (let i = 0; i < files.length; i += CONCURRENCY) {
  const batch = files.slice(i, i + CONCURRENCY);
  const results = await Promise.all(batch.map((f) => uploadOne(f)));
  for (const r of results) { manifest[r.publicId] = r.cloudId; if (r.status === "uploaded") uploaded++; else skipped++; }
  console.log(`Progress ${Math.min(i + CONCURRENCY, files.length)}/${files.length} (uploaded=${uploaded} skipped=${skipped})`);
}
const manifestPath = path.join(root, "src/data/cloudinary-attractions.json");
const existing = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, "utf8")) : {};
const sorted = Object.fromEntries(Object.entries({ ...existing, ...manifest }).sort(([a,b]) => a.localeCompare(b)));
fs.writeFileSync(manifestPath, JSON.stringify(sorted, null, 2) + "\n");
console.log(`Wrote ${Object.keys(sorted).length} entries to src/data/cloudinary-attractions.json`);
