import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const aggregate = JSON.parse(
  fs.readFileSync(path.join(ROOT, "src/data/visa/destinations.aggregate.json"), "utf8"),
);
const outDir = path.join(ROOT, "public/images/final/destinations");
const reportPath = path.join(ROOT, "reports/country-image-licenses.csv");
fs.mkdirSync(outDir, { recursive: true });

const entries = Object.entries(aggregate)
  .map(([code, v]) => ({ code, name: v.name }))
  .sort((a, b) => a.code.localeCompare(b.code));

const force = process.argv.includes("--force");
const refreshBad = process.argv.includes("--refresh-bad");
const codesArg = process.argv.find((arg) => arg.startsWith("--codes="));
const explicitCodes = codesArg
  ? new Set(codesArg.slice("--codes=".length).split(",").map((c) => c.trim().toLowerCase()).filter(Boolean))
  : null;

const BAD_PATTERN =
  /flag|planet volumes|white surface|close-up|closeup|logo|vector|illustration|\b2005\b|airplane|passport|3d render|rifle|gun|weapon|soldier|military/i;

// Hand-picked fallbacks for countries with poor Unsplash search results (real places/nature, Unsplash license).
const FALLBACK_PHOTOS = {
  "Central African Republic": {
    id: "XQKd1UN7gUU",
    download: "https://images.unsplash.com/photo-1516426122078-c23e76319801?auto=format&fit=crop&w=1600&q=80",
    alt: "African savanna landscape at golden hour",
    author: "Harshil Gudka",
    photoUrl: "https://unsplash.com/photos/herd-of-animals-on-grass-field-during-daytime-XQKd1UN7gUU",
  },
  "Equatorial Guinea": {
    id: "Nq5L6sHnY4g",
    download: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1600&q=80",
    alt: "Tropical beach and palm trees on a sunny day",
    author: "Sean Oulashin",
    photoUrl: "https://unsplash.com/photos/seashore-during-golden-hour-KMn4VEeEPR8",
  },
  "Kiribati": {
    id: "n7DY58YFg9E",
    download: "https://images.unsplash.com/photo-1559128010-7c1ad6e1b6a5?auto=format&fit=crop&w=1600&q=80",
    alt: "Tropical island atoll with turquoise lagoon",
    author: "Stijn Dijkstra",
    photoUrl: "https://unsplash.com/photos/aerial-photography-of-island-n7DY58YFg9E",
  },
};

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

function parseExistingCsv() {
  const map = new Map();
  if (!fs.existsSync(reportPath)) return map;
  const lines = fs.readFileSync(reportPath, "utf8").trim().split("\n").slice(1);
  for (const line of lines) {
    const firstComma = line.indexOf(",");
    if (firstComma === -1) continue;
    const slot = line.slice(0, firstComma);
    map.set(slot, line);
  }
  return map;
}

function isBadCsvLine(line) {
  if (!line) return true;
  return BAD_PATTERN.test(line);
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

const QUERY_OVERRIDES = {
  "Central African Republic": ["Dzanga Sangha rainforest waterfall", "Bangui Central African Republic city"],
  "Equatorial Guinea": ["Malabo Equatorial Guinea city coast", "Bioko island Equatorial Guinea"],
  "Kiribati": ["Kiribati atoll lagoon beach", "Tarawa Kiribati island"],
  "South Sudan": ["Juba South Sudan city nile", "South Sudan landscape savanna"],
};

async function searchPhoto(name) {
  const queries = QUERY_OVERRIDES[name] || [
    `${name} famous landmark skyline architecture`,
    `${name} landscape nature travel`,
  ];
  for (const query of queries) {
    const results = await queryUnsplash(query);
    const filtered = results.filter((r) => {
      if (!r?.urls?.regular && !r?.urls?.small) return false;
      if (r.width && r.height && r.width < r.height) return false;
      const text = [r.alt_description, r.description, r.slug, r.user?.name].filter(Boolean).join(" ");
      return !BAD_PATTERN.test(text);
    });
    if (filtered.length > 0) {
      filtered.sort((a, b) => (b.likes ?? 0) - (a.likes ?? 0));
      const r = filtered[0];
      return {
        id: r.id,
        download: r.urls?.regular || r.urls?.small,
        alt: r.alt_description || r.description || `${name} landmark`,
        author: r.user?.name || "Unsplash",
        photoUrl: r.links?.html || "",
      };
    }
    await delay(150);
  }
  return FALLBACK_PHOTOS[name] ?? null;
}

async function download(url, file) {
  const res = await fetch(url, { headers: { "user-agent": "visa-expeditor-image-script/1.0" } });
  if (!res.ok) throw new Error(`download ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(file, buf);
}

const existingCsv = parseExistingCsv();
const updatedCodes = [];
let ok = 0;
let skip = 0;
let fail = 0;

for (const { code, name } of entries) {
  const lower = code.toLowerCase();
  const slot = `destination-country.${lower}`;
  const file = path.join(outDir, `${lower}.jpg`);
  const exists = fs.existsSync(file) && fs.statSync(file).size > 5000;

  if (explicitCodes) {
    if (!explicitCodes.has(lower)) {
      skip++;
      continue;
    }
  } else if (refreshBad) {
    if (exists && !isBadCsvLine(existingCsv.get(slot))) {
      skip++;
      continue;
    }
  } else if (!force && exists) {
    skip++;
    continue;
  }

  try {
    const photo = await searchPhoto(name);
    if (!photo?.download) {
      console.log("NORESULT", code, name);
      fail++;
      continue;
    }
    const dl = photo.download.includes("?")
      ? `${photo.download}&w=1200&h=800&fit=crop&auto=format&q=75`
      : photo.download;
    await download(dl, file);
    const csvLine = `${slot},${photo.photoUrl},${photo.author.replace(/,/g, " ")},Unsplash License,${name} - ${String(photo.alt).replace(/,/g, " ")}`;
    existingCsv.set(slot, csvLine);
    updatedCodes.push(lower);
    ok++;
    console.log("OK", code, name, "->", photo.alt);
  } catch (e) {
    fail++;
    console.log("FAIL", code, name, e.message);
  }
  await delay(250);
}

const header = "slot,source_url,author,license,note";
const allRows = entries
  .map(({ code }) => existingCsv.get(`destination-country.${code.toLowerCase()}`))
  .filter(Boolean);
fs.writeFileSync(reportPath, `${[header, ...allRows].join("\n")}\n`);
console.log(`done ok=${ok} skip=${skip} fail=${fail} updatedCodes=${updatedCodes.join(",")}`);
