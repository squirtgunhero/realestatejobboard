import "server-only";
import { zipUnpackedSize } from "./resume-zip";

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
export const MAX_RESUME_BYTES = 4 * 1024 * 1024;

/** A problem with the upload the person can fix; its message is safe to show them. */
export class ResumeError extends Error {}

const MAX_UNPACKED_BYTES = 40 * 1024 * 1024;
const MAX_PDF_PAGES = 40;
const READ_TIMEOUT_MS = 15_000;

const timeLimit = <T>(work: Promise<T>): Promise<T> =>
  Promise.race([
    work,
    new Promise<never>((_, reject) => setTimeout(() => reject(new ResumeError("That file took too long to read. Try a simpler PDF or a Word version.")), READ_TIMEOUT_MS).unref()),
  ]);

/** Pull plain text out of an uploaded resume. Throws a user-facing message on failure. */
export async function resumeToText(file: File): Promise<{ text: string; buffer: Buffer; mime: string }> {
  const name = file.name.toLowerCase();
  const kind =
    file.type === "application/pdf" || name.endsWith(".pdf")
      ? "pdf"
      : file.type === DOCX || name.endsWith(".docx")
        ? "docx"
        : file.type === "text/plain" || name.endsWith(".txt")
          ? "txt"
          : null;
  if (!kind) throw new ResumeError("Upload a PDF, Word (.docx) or plain text file.");
  if (file.size > MAX_RESUME_BYTES) throw new ResumeError("Resumes can be up to 4 MB.");

  const buffer = Buffer.from(await file.arrayBuffer());
  // The name and type come from the browser, so check the file's contents match.
  const head = buffer.subarray(0, 5).toString("latin1");
  if (kind === "pdf" && head !== "%PDF-") throw new ResumeError("That file isn't a valid PDF.");
  if (kind === "docx" && !head.startsWith("PK\u0003\u0004")) throw new ResumeError("That file isn't a valid Word (.docx) document.");
  if (kind === "txt" && buffer.includes(0)) throw new ResumeError("That file isn't plain text.");
  let text = "";
  if (kind === "pdf") {
    const { extractText, getDocumentProxy } = await import("unpdf");
    const pdf = await timeLimit(getDocumentProxy(new Uint8Array(buffer)));
    if (pdf.numPages > MAX_PDF_PAGES) throw new ResumeError(`Resumes can be up to ${MAX_PDF_PAGES} pages.`);
    const out = await timeLimit(extractText(pdf, { mergePages: true }));
    text = Array.isArray(out.text) ? out.text.join("\n") : out.text;
  } else if (kind === "docx") {
    const unpacked = zipUnpackedSize(buffer);
    if (unpacked === 0 || unpacked > MAX_UNPACKED_BYTES) throw new ResumeError("That Word document is too large to read. Try saving it as a PDF.");
    const mammoth = await import("mammoth");
    text = (await timeLimit(mammoth.extractRawText({ buffer }))).value;
  } else {
    text = buffer.toString("utf8");
  }
  text = text.replace(/\u0000/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  if (text.length < 80) {
    throw new ResumeError("We couldn't read text from that file. If it's a scanned PDF, upload a Word or text version.");
  }
  const mime = kind === "pdf" ? "application/pdf" : kind === "docx" ? DOCX : "text/plain";
  return { text: text.slice(0, 60_000), buffer, mime };
}
