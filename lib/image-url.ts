/** Image addresses, safe to use in browser code. */

export const imageKey = (kind: "user" | "company", id: string) => `${kind}-${id}`;

/** Versioned URL, so a new upload shows at once while old ones can be cached for good. */
export function imageUrl(kind: "user" | "company", id: string, version: number | null | undefined) {
  return version ? `/api/image/${imageKey(kind, id)}?v=${version}` : null;
}
