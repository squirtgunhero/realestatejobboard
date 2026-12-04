/**
 * Total size a .docx (a zip file) claims to unpack to, read from its directory.
 * A few megabytes can be built to unpack into gigabytes; those are refused before opening.
 */
export function zipUnpackedSize(buf: Buffer): number {
  let total = 0;
  for (let i = buf.indexOf("PK\u0001\u0002", 0, "latin1"); i !== -1 && i + 28 <= buf.length; i = buf.indexOf("PK\u0001\u0002", i + 4, "latin1")) {
    total += buf.readUInt32LE(i + 24);
  }
  return total;
}
