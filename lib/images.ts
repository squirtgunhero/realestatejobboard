/**
 * Profile pictures and logos. The type comes from the file's own bytes, not the
 * name or browser-reported type, and only raster formats are accepted (no SVG,
 * which can carry script).
 */

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

const SIGNATURES: [string, (b: Uint8Array) => boolean][] = [
  ["image/png", (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47],
  ["image/jpeg", (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff],
  [
    "image/webp",
    (b) =>
      String.fromCharCode(b[0], b[1], b[2], b[3]) === "RIFF" && String.fromCharCode(b[8], b[9], b[10], b[11]) === "WEBP",
  ],
];

export function sniffImage(bytes: Uint8Array): string | null {
  if (bytes.length < 12) return null;
  return SIGNATURES.find(([, test]) => test(bytes))?.[0] ?? null;
}

export async function readImage(file: File): Promise<{ data: Buffer; mime: string }> {
  if (file.size === 0) throw new Error("Choose an image to upload.");
  if (file.size > MAX_IMAGE_BYTES) throw new Error("That image is over 2 MB. Try a smaller one.");
  const data = Buffer.from(await file.arrayBuffer());
  const mime = sniffImage(data);
  if (!mime) throw new Error("Use a PNG, JPG or WebP image.");
  return { data, mime };
}

export { imageKey, imageUrl } from "./image-url";
