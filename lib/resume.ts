import "server-only";

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
export const MAX_RESUME_BYTES = 5 * 1024 * 1024;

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
  if (!kind) throw new Error("Upload a PDF, Word (.docx) or plain text file.");
  if (file.size > MAX_RESUME_BYTES) throw new Error("Resumes can be up to 5 MB.");

  const buffer = Buffer.from(await file.arrayBuffer());
  let text = "";
  if (kind === "pdf") {
    const { extractText, getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(new Uint8Array(buffer));
    const out = await extractText(pdf, { mergePages: true });
    text = Array.isArray(out.text) ? out.text.join("\n") : out.text;
  } else if (kind === "docx") {
    const mammoth = await import("mammoth");
    text = (await mammoth.extractRawText({ buffer })).value;
  } else {
    text = buffer.toString("utf8");
  }
  text = text.replace(/\u0000/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  if (text.length < 80) {
    throw new Error("We couldn't read text from that file. If it's a scanned PDF, upload a Word or text version.");
  }
  const mime = kind === "pdf" ? "application/pdf" : kind === "docx" ? DOCX : "text/plain";
  return { text: text.slice(0, 60_000), buffer, mime };
}
