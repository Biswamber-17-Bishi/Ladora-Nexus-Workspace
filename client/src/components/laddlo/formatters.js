export const formatValue = (value) => {
  if (value === null || value === undefined || value === "") return "—";

  if (typeof value === "boolean") return value ? "true" : "false";

  if (typeof value === "number") {
    return Number.isFinite(value)
      ? value.toLocaleString(undefined, { maximumFractionDigits: 4 })
      : "—";
  }

  if (typeof value === "object") {
    try {
      return JSON.stringify(value).slice(0, 80);
    } catch {
      return String(value);
    }
  }

  const text = String(value);
  return text.length > 90 ? `${text.slice(0, 87)}…` : text;
};

export const formatNumber = (value) => {
  const number = Number(value);

  if (!Number.isFinite(number)) return "—";

  if (Math.abs(number) >= 1_000_000) return `${(number / 1_000_000).toFixed(1)}M`;
  if (Math.abs(number) >= 10_000) return `${(number / 1_000).toFixed(1)}k`;

  return number.toLocaleString(undefined, { maximumFractionDigits: 2 });
};

export const formatBytes = (bytes) => {
  const value = Number(bytes);

  if (!Number.isFinite(value) || value <= 0) return "—";

  const units = ["B", "KB", "MB", "GB"];
  let index = 0;
  let size = value;

  while (size >= 1024 && index < units.length - 1) {
    size /= 1024;
    index += 1;
  }

  return `${size.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
};

export const sectionTitle = "text-sm font-semibold text-ink";
export const subtle = "text-xs leading-5 text-muted";
