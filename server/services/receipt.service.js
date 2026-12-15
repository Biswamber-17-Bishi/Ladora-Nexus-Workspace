import PDFDocument from "pdfkit";

/**
 * Builds a payment receipt PDF. The caller pipes the returned document to
 * the response. Amounts are written as "INR 855.00" (not the ₹ glyph),
 * because the built-in PDF fonts do not contain it.
 */

const formatMinor = (minor, currency = "INR") =>
  `${currency} ${(Number(minor || 0) / 100).toFixed(2)}`;

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "-";

export const buildReceiptDocument = ({ payment, subscription, user }) => {
  const doc = new PDFDocument({ size: "A4", margin: 56 });
  const currency = payment.currency || "INR";

  const ink = "#0f172a";
  const muted = "#64748b";
  const line = "#e2e8f0";
  const accent = "#0891b2";

  // Header
  doc
    .fillColor(ink)
    .font("Helvetica-Bold")
    .fontSize(20)
    .text("Ladora Nexus");
  doc
    .fillColor(muted)
    .font("Helvetica")
    .fontSize(9)
    .text("AI Workspace  ·  Subscription receipt");
  doc.moveDown(0.4);
  doc
    .strokeColor(line)
    .lineWidth(1)
    .moveTo(56, doc.y)
    .lineTo(539, doc.y)
    .stroke();
  doc.moveDown(1.2);

  doc.fillColor(ink).font("Helvetica-Bold").fontSize(16).text("Payment Receipt");
  doc.moveDown(0.8);

  // Meta
  const meta = [
    ["Receipt number", payment.receipt || String(payment._id || payment.id || "-")],
    ["Issued", formatDate(payment.paidAt || payment.createdAt || new Date())],
    ["Payment status", String(payment.status || "-").toUpperCase()],
  ];

  doc.font("Helvetica").fontSize(10);
  for (const [label, value] of meta) {
    doc.fillColor(muted).text(`${label}`, { continued: true, width: 160 });
    doc.fillColor(ink).text(`  ${value}`);
  }

  doc.moveDown(1);
  doc.fillColor(muted).fontSize(9).text("BILLED TO");
  doc
    .fillColor(ink)
    .font("Helvetica-Bold")
    .fontSize(11)
    .text(user?.fullName || "-");
  doc
    .font("Helvetica")
    .fontSize(10)
    .fillColor(muted)
    .text(user?.email || "-");
  doc.moveDown(1.2);

  // Line items
  const months = subscription?.intervalMonths || "-";
  const base = payment.metadata?.listPriceMinor;
  const savings = payment.metadata?.savingsMinor;

  const row = (label, value, bold = false) => {
    const y = doc.y;
    doc
      .font(bold ? "Helvetica-Bold" : "Helvetica")
      .fontSize(10)
      .fillColor(bold ? ink : muted)
      .text(label, 56, y, { width: 360 });
    doc
      .fillColor(bold ? ink : ink)
      .text(value, 416, y, { width: 123, align: "right" });
    doc.moveDown(0.6);
  };

  doc
    .strokeColor(line)
    .moveTo(56, doc.y)
    .lineTo(539, doc.y)
    .stroke();
  doc.moveDown(0.6);

  row(`Nexus Pro subscription - ${months} month(s)`, formatMinor(payment.amountMinor, currency));

  if (Number(base) > 0 && Number(base) !== Number(payment.amountMinor)) {
    row("List price", formatMinor(base, currency));
    if (Number(savings) > 0) row("Discount", `- ${formatMinor(savings, currency)}`);
  }

  doc.moveDown(0.2);
  doc
    .strokeColor(line)
    .moveTo(56, doc.y)
    .lineTo(539, doc.y)
    .stroke();
  doc.moveDown(0.6);

  row("Total paid", formatMinor(payment.amountMinor, currency), true);

  if (Number(payment.refundedAmountMinor) > 0) {
    row("Refunded", formatMinor(payment.refundedAmountMinor, currency));
  }

  doc.moveDown(1.2);

  // Payment details
  doc.fillColor(muted).font("Helvetica").fontSize(9).text("PAYMENT DETAILS");
  doc.moveDown(0.4);

  const details = [
    ["Method", payment.method || "-"],
    ["Provider", payment.provider || "-"],
    ["Gateway order", payment.providerRef || "-"],
    ["Gateway payment", payment.providerPaymentId || "-"],
    ["Subscription period", subscription?.currentPeriodStart
      ? `${formatDate(subscription.currentPeriodStart)} - ${formatDate(subscription.currentPeriodEnd)}`
      : "-"],
  ];

  for (const [label, value] of details) {
    doc.fillColor(muted).fontSize(10).text(label, { continued: true, width: 160 });
    doc.fillColor(ink).text(`  ${value}`);
  }

  doc.moveDown(2);

  // Footer
  doc
    .strokeColor(line)
    .moveTo(56, doc.y)
    .lineTo(539, doc.y)
    .stroke();
  doc.moveDown(0.6);
  doc
    .fillColor(muted)
    .fontSize(8)
    .text(
      "This is a computer-generated receipt and does not require a signature. " +
        "For billing questions, contact support with the receipt number above.",
      { width: 483 }
    );
  doc
    .fillColor(accent)
    .fontSize(8)
    .text("Ladora Nexus  ·  Secure subscription billing", { width: 483 });

  doc.end();

  return doc;
};
