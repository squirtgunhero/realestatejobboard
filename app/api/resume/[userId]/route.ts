import { and, eq } from "drizzle-orm";
import { currentUser } from "@/lib/auth";
import { db, schema } from "@/lib/db";

/**
 * Serves a candidate's original resume file. Allowed for the candidate, or for
 * an employer whose role (?job=) the candidate applied to or is visible for.
 */
export async function GET(req: Request, { params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  const viewer = await currentUser();
  if (!viewer) return new Response("Sign in to view resumes.", { status: 401 });

  const profile = await db.select().from(schema.profiles).where(eq(schema.profiles.userId, userId)).get();
  if (!profile?.resumeFile) return new Response("No resume on file.", { status: 404 });

  let allowed = viewer.id === userId || viewer.role === "admin";
  if (!allowed && viewer.role === "employer") {
    const jobId = new URL(req.url).searchParams.get("job") ?? "";
    const job = await db
      .select({ id: schema.jobs.id })
      .from(schema.jobs)
      .innerJoin(schema.companies, eq(schema.companies.id, schema.jobs.companyId))
      .where(and(eq(schema.jobs.id, jobId), eq(schema.companies.ownerId, viewer.id)))
      .get();
    if (job) {
      const applied = await db
        .select({ id: schema.applications.id })
        .from(schema.applications)
        .where(and(eq(schema.applications.jobId, job.id), eq(schema.applications.userId, userId)))
        .get();
      allowed = !!applied || profile.visibleToEmployers;
    }
  }
  if (!allowed) return new Response("You don't have access to this resume.", { status: 403 });

  const name = (profile.resumeFileName ?? "resume").replace(/[^\w.\- ]/g, "_");
  return new Response(new Uint8Array(profile.resumeFile), {
    headers: {
      "Content-Type": profile.resumeMime ?? "application/octet-stream",
      "Content-Disposition": `inline; filename="${name}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
