import type { SyntheticEvent } from "react";

/**
 * Derive the thumbnail path for a full-size photo path. Photos live in parallel
 * `full/` and `thumbnails/` folders with identical filenames, so the small
 * version used in grids/strips is just the full path with the folder swapped.
 */
export function thumbnailFor(image: string): string {
  return image.replace("/full/", "/thumbnails/");
}

/** Photo-like covers come in two widths: 1600px, and 1200px for phones, named "…-small". SVG covers need only one file. */
export function coverSrcSet(image: string): string | undefined {
  if (image.endsWith(".svg")) return undefined;
  return `${image.replace(".webp", "-small.webp")} 1200w, ${image} 1600w`;
}

/**
 * onError handler that swaps a broken image for a placeholder. Guards against an
 * infinite loop if the placeholder itself fails.
 */
export function placeholderOnError(title: string, size = "400x400") {
  return (e: SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (img.src.startsWith("https://via.placeholder.com/")) return;
    img.removeAttribute("srcset");
    img.src = `https://via.placeholder.com/${size}?text=${encodeURIComponent(title)}`;
  };
}
