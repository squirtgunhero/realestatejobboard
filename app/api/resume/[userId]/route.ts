import { eq } from "drizzle-orm";
import { currentUser } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { mayViewCandidate } from "@/lib/queries";
import { first } from "@/lib/db/first";

/**
 * Serves a candidate's original resume file: to the candidate, and to employers
 * when the candidate is visible to employers or applied to one of their roles.
 */
export async function GET(_: Request, { params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  if (!(await currentUser())) return new Response("Sign in to view resumes.", { status: 401 });

  const profile = await db.select().from(schema.profiles).where(eq(schema.profiles.userId, userId)).limit(1).then(first);
  if (!profile?.resumeFile) return new Response("No resume on file.", { status: 404 });
  if (!(await mayViewCandidate(userId))) return new Response("You don't have access to this resume.", { status: 403 });

  const name = (profile.resumeFileName ?? "resume").replace(/[^\w.\- ]/g, "_").slice(0, 120);
  // Only the three types uploads are checked against; anything else downloads rather than opens.
  const mime = profile.resumeMime ?? "";
  const known = mime === "application/pdf" || mime === "text/plain";
  return new Response(new Uint8Array(profile.resumeFile), {
    headers: {
      "Content-Type": known ? (mime === "text/plain" ? "text/plain; charset=utf-8" : mime) : "application/octet-stream",
      "Content-Disposition": `${known ? "inline" : "attachment"}; filename="${name}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
    },
  });
}
