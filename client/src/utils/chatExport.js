import { jsPDF } from "jspdf";

/**
 * Client-side conversation export (Markdown + PDF).
 * Everything is generated in the browser from messages already loaded for
 * the signed-in user — nothing is uploaded and no share links are created,
 * so private conversations stay private.
 */

const roleLabel = (role) => (role === "user" ? "You" : "Assistant");

const statusSuffix = (m) => {
  if (m.status === "stopped") return " (stopped)";
  if (m.status === "failed") return " (failed)";
  return "";
};

const fmtTime = (iso) => (iso ? new Date(iso).toLocaleString() : "");

const safeName = (title) =>
  (title || "conversation")
    .replace(/[\\/:*?"<>|]+/g, "")
    .trim()
    .slice(0, 60) || "conversation";

export const buildMarkdown = (chat, messages) => {
  const lines = [`# ${chat?.title || "Conversation"}`, ""];
  lines.push(`_Exported from Ladora Nexus AI Chat on ${new Date().toLocaleString()}_`, "");
  for (const m of messages) {
    lines.push(`## ${roleLabel(m.role)}${statusSuffix(m)} — ${fmtTime(m.createdAt)}`, "");
    if (m.attachments?.length) {
      for (const a of m.attachments) lines.push(`> Attachment: ${a.filename}`);
      lines.push("");
    }
    lines.push(m.text || "_(empty)_", "");
  }
  return lines.join("\n");
};

const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};

export const exportMarkdown = (chat, messages) => {
  const md = buildMarkdown(chat, messages);
  downloadBlob(new Blob([md], { type: "text/markdown;charset=utf-8" }), `${safeName(chat?.title)}.md`);
};

// jspdf's built-in fonts render WinAnsi only; map everything else to "?"
// so exotic emoji/CJK never produce a blank page (Markdown keeps them).
// eslint-disable-next-line no-control-regex -- intentionally matching control chars
const UNSUPPORTED_PDF = /[^\x09\x0A\x0D\x20-\xFF\u2013\u2014\u2026]/g;
const sanitizePdf = (t) => t.replace(UNSUPPORTED_PDF, "?");

export const exportPdf = (chat, messages) => {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 48;
  const maxWidth = pageWidth - margin * 2;
  let y = margin;

  const newPageIfNeeded = (needed) => {
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text(sanitizePdf(chat?.title || "Conversation"), margin, y);
  y += 18;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(
    sanitizePdf(`Exported from Ladora Nexus AI Chat on ${new Date().toLocaleString()}`),
    margin,
    y
  );
  y += 22;

  for (const m of messages) {
    newPageIfNeeded(42);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.text(
      sanitizePdf(`${roleLabel(m.role)}${statusSuffix(m)} — ${fmtTime(m.createdAt)}`),
      margin,
      y
    );
    y += 15;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    const attachmentNote = m.attachments?.length
      ? `[attachments: ${m.attachments.map((a) => a.filename).join(", ")}]\n`
      : "";
    const body = attachmentNote + (m.text || "(empty)");
    for (const paragraph of sanitizePdf(body).split("\n")) {
      const wrapped = doc.splitTextToSize(paragraph || " ", maxWidth);
      for (const line of wrapped) {
        newPageIfNeeded(15);
        doc.text(line, margin, y);
        y += 13.5;
      }
      y += 4;
    }
    y += 12;
  }

  doc.save(`${safeName(chat?.title)}.pdf`);
};
