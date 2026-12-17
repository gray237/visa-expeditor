import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const guides = JSON.parse(
  fs.readFileSync(path.join(ROOT, "messages/en/destinationGuides.json"), "utf8"),
);
const destinations = JSON.parse(
  fs.readFileSync(path.join(ROOT, "src/lib/destinations.ts"), "utf8")
    .match(/export const DESTINATIONS: Destination\[\] = (\[[\s\S]*?\]);/)[1]
    .replace(/(\w+):/g, '"$1":')
    .replace(/'/g, '"')
    .replace(/,\s*]/g, "]")
);
const codeByKey = Object.fromEntries(destinations.map((d) => [d.key, d.countryCode.toLowerCase()]));
const nameByKey = Object.fromEntries(destinations.map((d) => [d.key, d.key]));

const outDir = path.join(ROOT, "public/images/final/attractions");
const reportPath = path.join(ROOT, "reports/attraction-image-licenses.csv");
fs.mkdirSync(outDir, { recursive: true });

const force = process.argv.includes("--force");
const codesArg = process.argv.find((arg) => arg.startsWith("--codes="));
const onlyCodes = codesArg
  ? new Set(codesArg.slice("--codes=".length).split(",").map((c) => c.trim().toLowerCase()).filter(Boolean))
  : null;

const BAD_PATTERN =
  /flag|planet volumes|white surface|close-up|closeup|logo|vector|illustration|\b2005\b|airplane|passport|3d render|rifle|gun|weapon|soldier|military|map of/i;

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

function slugify(s) {
  return s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function parseExistingCsv() {
  const map = new Map();
  if (!fs.existsSync(reportPath)) return map;
  const lines = fs.readFileSync(reportPath, "utf8").trim().split("\n").slice(1);
  for (const line of lines) {
    const firstComma = line.indexOf(",");
    if (firstComma === -1) continue;
    map.set(line.slice(0, firstComma), line);
  }
  return map;
}

async function queryUnsplash(query) {
  const q = encodeURIComponent(query);
  const url = `https://unsplash.com/napi/search/photos?query=${q}&per_page=10&orientation=landscape`;
  const res = await fetch(url, {
    headers: { accept: "application/json", "user-agent": "visa-expeditor-image-script/1.0" },
  });
  if (!res.ok) throw new Error(`search ${res.status}`);
  const json = await res.json();
  return json.results ?? [];
}

async function searchPhoto(attraction, countryName) {
  const queries = [
    `${attraction} ${countryName} landmark`,
    `${attraction} travel`,
    `${countryName} ${attraction}`,
  ];
  for (const query of queries) {
    const results = await queryUnsplash(query);
    const filtered = results.filter((r) => {
      if (!r?.urls?.regular && !r?.urls?.small) return false;
      if (r.width && r.height && r.width < r.height) return false;
      const text = [r.alt_description, r.description, r.slug].filter(Boolean).join(" ");
      return !BAD_PATTERN.test(text);
    });
    if (filtered.length > 0) {
      filtered.sort((a, b) => (b.likes ?? 0) - (a.likes ?? 0));
      const r = filtered[0];
      return {
        download: r.urls?.regular || r.urls?.small,
        alt: r.alt_description || r.description || attraction,
        author: r.user?.name || "Unsplash",
        photoUrl: r.links?.html || "",
      };
    }
    await delay(150);
  }
  return null;
}

async function download(url, file) {
  const res = await fetch(url, { headers: { "user-agent": "visa-expeditor-image-script/1.0" } });
  if (!res.ok) throw new Error(`download ${res.status}`);
  fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
}

const existingCsv = parseExistingCsv();
const rows = new Map(existingCsv);
let ok = 0, skip = 0, fail = 0;

const SKIP_KEYS = new Set(["eyebrow", "heading", "subtitle"]);
for (const [key, value] of Object.entries(guides)) {
  if (SKIP_KEYS.has(key)) continue;
  const code = codeByKey[key];
  if (!code) continue;
  if (onlyCodes && !onlyCodes.has(code)) continue;
  const attractions = value.attractions || [];
  const countryName = key.replace(/([A-Z])/g, " $1").trim();
  for (let i = 0; i < attractions.length; i++) {
    const attraction = attractions[i];
    const slug = slugify(attraction.name);
    const slot = `attraction.${code}.${i + 1}-${slug}`;
    const file = path.join(outDir, `${code}-${i + 1}-${slug}.jpg`);
    const exists = fs.existsSync(file) && fs.statSync(file).size > 5000;
    if (!force && exists) { skip++; continue; }
    try {
      const photo = await searchPhoto(attraction.name, countryName);
      if (!photo) { console.log("NORESULT", code, attraction.name); fail++; continue; }
      await download(photo.download, file);
      rows.set(slot, `${slot},${photo.photoUrl},${photo.author},Unsplash License,${(attraction.name + " - " + (photo.alt || "")).replace(/,/g, " ")}`);
      console.log("OK", code, attraction.name);
      ok++;
      await delay(250);
    } catch (e) {
      console.log("FAIL", code, attraction.name, e.message);
      fail++;
    }
  }
}

const header = "slot,source_url,author,license,note";
const lines = [header, ...[...rows.keys()].sort().map((k) => rows.get(k))];
fs.writeFileSync(reportPath, lines.join("\n") + "\n");
console.log(`done ok=${ok} skip=${skip} fail=${fail} totalRows=${rows.size}`);
