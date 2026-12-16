import type { ImageSlot } from "@/lib/image-slots";

export interface ComingSoonRoute {
  /** Route path without the locale prefix. */
  path: string;
  /** Key under `items` in the comingSoon namespace. */
  key: string;
  /** Hero image slot. */
  slot: ImageSlot;
}

/**
 * Routes that exist and must return HTTP 200 with a noindex ComingSoon page
 * (P1-2). They are intentionally excluded from the sitemap.
 */
export const COMING_SOON_ROUTES: ComingSoonRoute[] = [];

const BY_PATH = new Map(COMING_SOON_ROUTES.map((route) => [route.path, route]));

export function comingSoonRouteForPath(path: string): ComingSoonRoute | undefined {
  return BY_PATH.get(path);
}

export function comingSoonRouteForSlug(slug: string[]): ComingSoonRoute | undefined {
  if (slug.length === 0) return undefined;
  return BY_PATH.get(`/${slug.join("/")}`);
}

export function comingSoonSlugs(): string[][] {
  return COMING_SOON_ROUTES.map((route) => route.path.replace(/^\//, "").split("/"));
}
