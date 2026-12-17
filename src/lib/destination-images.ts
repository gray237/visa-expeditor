import fs from "node:fs";
import path from "node:path";
import { cloudinaryDestinationUrl } from "@/lib/cloudinary-images";

let attractionIndex: Map<string, string[]> | null = null;

function buildIndex() {
  const map = new Map<string, string[]>();
  const dir = path.join(process.cwd(), "public/images/final/attractions");
  let files: string[] = [];
  try {
    files = fs.readdirSync(dir);
  } catch {
    return map;
  }
  for (const file of files) {
    if (!file.endsWith(".jpg")) continue;
    const m = file.match(/^([a-z]{2})-\d+-.+\.jpg$/i);
    if (!m) continue;
    const code = m[1].toLowerCase();
    const arr = map.get(code) ?? [];
    arr.push(`/images/final/attractions/${file}`);
    map.set(code, arr);
  }
  for (const [k, arr] of map) arr.sort();
  return map;
}

function getIndex() {
  if (!attractionIndex) attractionIndex = buildIndex();
  return attractionIndex;
}

export function attractionImagesForCountry(code: string): string[] {
  return getIndex().get(code.toLowerCase()) ?? [];
}

export function pickDestinationImage(code: string, seed = 0): string | null {
  const attractions = attractionImagesForCountry(code);
  if (attractions.length > 0) {
    const idx = Math.abs(seed) % attractions.length;
    return attractions[idx];
  }
  return cloudinaryDestinationUrl(code);
}

export function pickDestinationImages(codes: string[]): Record<string, string | null> {
  // randomize per call
  const out: Record<string, string | null> = {};
  for (const code of codes) {
    const attractions = attractionImagesForCountry(code);
    if (attractions.length > 0) {
      out[code.toLowerCase()] = attractions[Math.floor(Math.random() * attractions.length)];
    } else {
      out[code.toLowerCase()] = cloudinaryDestinationUrl(code);
    }
  }
  return out;
}
