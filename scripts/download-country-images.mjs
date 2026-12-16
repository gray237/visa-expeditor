import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const aggregate = JSON.parse(fs.readFileSync(path.join(ROOT, "src/data/visa/destinations.aggregate.json"), "utf8"));
const outDir = path.join(ROOT, "public/images/final/destinations");
fs.mkdirSync(outDir, { recursive: true });

const entries = Object.entries(aggregate).map(([code, v]) => ({ code, name: v.name })).sort((a,b)=>a.code.localeCompare(b.code));
const limit = Number(process.argv[2] || "0"); // 0 = all
const force = process.argv.includes("--force");
const delay = (ms) => new Promise((r) => setTimeout(r, ms));

async function searchPhoto(name, code) {
  const q = encodeURIComponent(`${name} famous landmark travel`);
  const url = `https://unsplash.com/napi/search/photos?query=${q}&per_page=1&orientation=landscape`;
  const res = await fetch(url, { headers: { "accept": "application/json", "user-agent": "visa-expeditor-image-script/1.0" } });
  if (!res.ok) throw new Error(`search ${code} ${res.status}`);
  const json = await res.json();
  const r = json.results?.[0];
  if (!r) return null;
  return {
    id: r.id,
    download: r.urls?.regular || r.urls?.small,
    alt: r.alt_description || r.description || `${name} landmark`,
    author: r.user?.name,
    authorUrl: r.user?.links?.html,
    photoUrl: r.links?.html,
  };
}

async function download(url, file) {
  const res = await fetch(url, { headers: { "user-agent": "visa-expeditor-image-script/1.0" } });
  if (!res.ok) throw new Error(`download ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(file, buf);
}

const licenses = ["slot,source_url,author,license,note"];
let ok = 0, skip = 0, fail = 0;
const selected = limit > 0 ? entries.slice(0, limit) : entries;
for (const { code, name } of selected) {
  const file = path.join(outDir, `${code.toLowerCase()}.jpg`);
  if (!force && fs.existsSync(file) && fs.statSync(file).size > 5000) { skip++; continue; }
  try {
    const photo = await searchPhoto(name, code);
    if (!photo?.download) { console.log("NORESULT", code, name); fail++; continue; }
    // request a reasonable size
    const dl = photo.download.includes("?") ? `${photo.download}&w=1200&h=800&fit=crop&auto=format&q=75` : photo.download;
    await download(dl, file);
    licenses.push(`destination-country.${code.toLowerCase()},${photo.photoUrl || ""},${(photo.author||"").replace(/,/g," ")},Unsplash License,${name} - ${String(photo.alt).replace(/,/g," ")}`);
    ok++;
    console.log("OK", code, name);
  } catch (e) {
    fail++;
    console.log("FAIL", code, name, e.message);
  }
  await delay(250);
}

const report = path.join(ROOT, "reports/country-image-licenses.csv");
fs.writeFileSync(report, licenses.join("\n") + "\n");
console.log(`done ok=${ok} skip=${skip} fail=${fail} total=${selected.length}`);
