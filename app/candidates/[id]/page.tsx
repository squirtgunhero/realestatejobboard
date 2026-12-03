import { and, desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar, LinkList } from "@/components/ui";
import { currentUser } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { SEGMENT_LABEL, SENIORITY_LABEL, ago } from "@/lib/format";
import { LINK_SETS } from "@/lib/links";
import { mayViewCandidate } from "@/lib/queries";
import { first } from "@/lib/db/first";

export const metadata: Metadata = { title: "Candidate", robots: { index: false } };

const STATUS_LABEL: Record<string, string> = {
  new: "New",
  reviewing: "Reviewing",
  interview: "Interviewing",
  offer: "Offer",
  declined: "Declined",
};

/** A candidate's profile, as employers see it. Private to the candidate and to employers allowed to see them. */
export default async function CandidatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewer = await currentUser();
  if (!viewer || !(await mayViewCandidate(id))) notFound();

  const row = await db
    .select({ user: schema.users, profile: schema.profiles })
    .from(schema.users)
    .innerJoin(schema.profiles, eq(schema.profiles.userId, schema.users.id))
    .where(and(eq(schema.users.id, id), eq(schema.users.role, "candidate")))
    .limit(1).then(first);
  if (!row) notFound();
  const { user, profile } = row;
  const self = viewer.id === id;

  const applications =
    viewer.role === "employer"
      ? await db
          .select({ app: schema.applications, job: schema.jobs })
          .from(schema.applications)
          .innerJoin(schema.jobs, eq(schema.jobs.id, schema.applications.jobId))
          .innerJoin(schema.companies, eq(schema.companies.id, schema.jobs.companyId))
          .where(and(eq(schema.applications.userId, id), eq(schema.companies.ownerId, viewer.id)))
          .orderBy(desc(schema.applications.createdAt))
      : [];

  const facts = [
    profile.location,
    profile.seniority && SENIORITY_LABEL[profile.seniority],
    profile.yearsExperience != null && `${profile.yearsExperience} years in the business`,
    profile.openToRemote && "Open to remote",
  ].filter(Boolean) as string[];

  return (
    <>
      {self && (
        <div className="bg-brand text-white">
          <p className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-3 px-5 py-3 text-[15px] md:px-8">
            This is how employers see your profile{profile.visibleToEmployers ? "." : ", once you let them find you."}
            <Link href="/me#preferences" className="underline underline-offset-4">Edit your profile</Link>
          </p>
        </div>
      )}
      <header className="bg-ink text-white">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-8 px-5 pt-12 pb-12 sm:flex-row sm:items-center md:px-8">
          <Avatar person={user} size={128} tone="dark" />
          <div className="min-w-0">
            <h1 className="display text-[clamp(2.3rem,4.6vw,3.6rem)]">{user.name}</h1>
            {profile.headline && <p className="mt-2 text-[19px] text-white/80">{profile.headline}</p>}
            {facts.length > 0 && <p className="mt-3 text-[15px] text-white/55">{facts.join(", ")}</p>}
            <div className="mt-5">
              <LinkList links={user.links} order={LINK_SETS.candidate} tone="dark" />
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1240px] gap-12 px-5 pt-12 md:px-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-16">
        <div>
          <section>
            <h2 className="display text-[28px]">About</h2>
            {profile.about ? (
              <p className="mt-4 max-w-[68ch] text-[17px] leading-[1.65] whitespace-pre-line text-ink/85">{profile.about}</p>
            ) : (
              <p className="mt-4 text-muted">{self ? "Add a few lines about yourself on your profile." : `${user.name.split(" ")[0]} hasn't written an About section yet.`}</p>
            )}
          </section>

          {profile.skills.length > 0 && (
            <section className="mt-12">
              <h2 className="display text-[28px]">Skills from their resume</h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {profile.skills.map((s) => (
                  <li key={s} className="border border-ink/20 px-3 py-1.5 text-[14px]">{s}</li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="space-y-8 lg:sticky lg:top-[92px] lg:self-start">
          <div className="bg-paper p-6">
            {profile.resumeFileName ? (
              <>
                <p className="text-[15px] text-muted">Resume</p>
                <p className="mt-1 truncate">{profile.resumeFileName}</p>
                <a href={`/api/resume/${user.id}`} className="btn-ink mt-4 w-full">Open resume</a>
              </>
            ) : (
              <p className="text-muted">No resume on file yet.</p>
            )}
            {profile.segments.length > 0 && (
              <div className="mt-6 border-t border-ink/12 pt-5">
                <p className="text-[15px] text-muted">Looking for</p>
                <p className="mt-1">{profile.segments.map((s) => SEGMENT_LABEL[s]).join(", ")}</p>
              </div>
            )}
          </div>

          {applications.length > 0 && (
            <div>
              <h2 className="border-b border-ink pb-3 text-lg">Applied to your roles</h2>
              <ul>
                {applications.map(({ app, job }) => (
                  <li key={app.id} className="flex items-baseline justify-between gap-4 border-b border-ink/12 py-3.5">
                    <div className="min-w-0">
                      <Link href={`/employer/jobs/${job.id}`} className="hover:text-brand">{job.title}</Link>
                      <p className="text-sm text-muted">{STATUS_LABEL[app.status]}, {ago(app.createdAt).toLowerCase()}</p>
                    </div>
                    <span className={`tabular-nums ${app.matchScore >= 70 ? "text-brand" : ""}`}>{app.matchScore}%</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
