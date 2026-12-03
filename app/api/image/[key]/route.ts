import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { mayViewCandidate } from "@/lib/queries";

/**
 * Serves profile pictures and company logos.
 * Logos and hiring contacts' photos are public. A candidate's photo is shown to
 * the candidate, and to employers when the candidate is visible to employers or
 * has applied to one of their roles, the same rule as their resume.
 */
export async function GET(_: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const m = key.match(/^(user|company)-([\w-]{1,64})$/);
  if (!m) return new Response("Not found", { status: 404 });
  const [, kind, id] = m;

  const image = await db.select().from(schema.images).where(eq(schema.images.id, key)).get();
  if (!image) return new Response("Not found", { status: 404 });

  let isPublic = kind === "company";
  if (kind === "user") {
    const owner = await db.select({ role: schema.users.role }).from(schema.users).where(eq(schema.users.id, id)).get();
    if (!owner) return new Response("Not found", { status: 404 });
    isPublic = owner.role !== "candidate";
    if (!isPublic && !(await mayViewCandidate(id))) return new Response("Not found", { status: 404 });
  }

  return new Response(new Uint8Array(image.data), {
    headers: {
      "Content-Type": image.mime,
      "Cache-Control": isPublic ? "public, max-age=31536000, immutable" : "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
    },
  });
}
