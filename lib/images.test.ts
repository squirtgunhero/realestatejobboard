import assert from "node:assert/strict";
import { test } from "node:test";
import { sniffImage } from "./images";

const pad = (head: number[]) => new Uint8Array([...head, ...new Array(16).fill(0)]);

test("recognizes PNG, JPEG and WebP from their bytes", () => {
  assert.equal(sniffImage(pad([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a])), "image/png");
  assert.equal(sniffImage(pad([0xff, 0xd8, 0xff, 0xe0])), "image/jpeg");
  const webp = new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ");
  assert.equal(sniffImage(webp), "image/webp");
});

test("refuses SVG and other files, whatever they are called", () => {
  assert.equal(sniffImage(new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>')), null);
  assert.equal(sniffImage(new TextEncoder().encode("%PDF-1.7 hello there")), null);
});
