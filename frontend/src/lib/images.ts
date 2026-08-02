import raw from "@/data/images.json";

export type Photo = {
  id: number;
  alt: string;
  photographer: string;
  photographer_url: string;
  pexels_url: string;
  src_large2x: string;
  src_large: string;
  avg_color: string;
  width: number;
  height: number;
};

const data = raw as { source: string; photos: Photo[] };

/**
 * Imagery is fetched from Pexels at build-prep time and committed as JSON.
 * If the list is empty the layout falls back to a pure-CSS gradient, so the page
 * never renders a broken image.
 */
export const PHOTOS: Photo[] = data.photos ?? [];

export function photo(index: number): Photo | null {
  return PHOTOS[index] ?? null;
}

/** Unique photographers, for the single consolidated credit line in the footer. */
export function credits(): { name: string; url: string }[] {
  const seen = new Map<string, string>();
  for (const p of PHOTOS) seen.set(p.photographer, p.photographer_url);
  return [...seen].map(([name, url]) => ({ name, url }));
}
