import destinationManifest from "@/data/cloudinary-destinations.json";
import attractionManifest from "@/data/cloudinary-attractions.json";

const manifest = destinationManifest as Record<string, string>;
const aManifest = attractionManifest as Record<string, string>;

export function cloudinaryImageUrl(path: string): string | null {
  const cloudName = (
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ||
    process.env.CLOUDINARY_CLOUD_NAME ||
    ""
  ).trim();
  if (!cloudName) return null;

  const cleanPath = path.replace(/^\/+/, "");
  return `https://res.cloudinary.com/${encodeURIComponent(cloudName)}/image/upload/f_auto,q_auto/${cleanPath}`;
}

export function cloudinaryDestinationUrl(code: string): string | null {
  const publicId = manifest[code.toLowerCase()];
  if (!publicId) return null;
  return cloudinaryImageUrl(`${publicId}.jpg`);
}

export function cloudinaryAttractionUrl(slug: string): string | null {
  const publicId = aManifest[slug];
  if (!publicId) return null;
  return cloudinaryImageUrl(`${publicId}.jpg`);
}

export function attractionImageSrc(slug: string): string | null {
  // Prefer local downloaded image path (always available when downloaded).
  // The slug format is: {countryCode}-{index}-{name-slug}
  // We return the local public path; callers can use it directly.
  return `/images/final/attractions/${slug}.jpg`;
}
