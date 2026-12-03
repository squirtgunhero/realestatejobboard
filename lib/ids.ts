import { randomBytes } from "node:crypto";

export function newId(): string {
  return randomBytes(10).toString("base64url");
}

export function shortId(): string {
  return randomBytes(3).toString("hex");
}
