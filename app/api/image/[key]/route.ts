import { eq } from "drizzle-orm";
import { currentUser } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { mayViewCandidate } from "@/lib/queries";
import { first } from "@/lib/db/first";

/**
 * Serves profile pictures and company logos, to signed-in members only.
 * Logos and hiring contacts' photos go to any member. A candidate's photo goes
 * to the candidate, and to employers when the candidate is visible to employers
 * or has applied to one of their roles, the same rule as their resume.
 */
export async function GET(_: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const m = key.match(/^(user|company)-([\w-]{1,64})$/);
  if (!m) return new Response("Not found", { status: 404 });
  const [, kind, id] = m;

  if (!(await currentUser())) return new Response("Not found", { status: 404 });
  const image = await db.select().from(schema.images).where(eq(schema.images.id, key)).limit(1).then(first);
  if (!image) return new Response("Not found", { status: 404 });

  let candidate = false;
  if (kind === "user") {
    const owner = await db.select({ role: schema.users.role }).from(schema.users).where(eq(schema.users.id, id)).limit(1).then(first);
    if (!owner) return new Response("Not found", { status: 404 });
    candidate = owner.role === "candidate";
    if (candidate && !(await mayViewCandidate(id))) return new Response("Not found", { status: 404 });
  }

  return new Response(new Uint8Array(image.data), {
    headers: {
      "Content-Type": image.mime,
      // Private: shared caches must not hand a members-only image to signed-out visitors.
      // Candidates' photos expire sooner, so turning off visibility takes effect.
      "Cache-Control": candidate ? "private, max-age=3600" : "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
    },
  });
}
