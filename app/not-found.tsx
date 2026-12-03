import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-5 pt-24">
      <h1 className="display text-[3rem]">That page isn&rsquo;t here</h1>
      <p className="mt-4 text-lg text-muted">The role may have been filled and removed, or the link has a typo.</p>
      <Link href="/jobs" className="btn-ink mt-8">Browse open roles</Link>
    </div>
  );
}
