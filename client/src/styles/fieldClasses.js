/**
 * Canonical field styles for form controls across the app.
 * Match ui/Input.jsx: token colors, uniform h-11 (44px) height,
 * text-sm, accent focus ring. Textareas get fieldAreaClass instead
 * so rows/min-height keep working.
 */
export const fieldClass =
  "h-11 w-full rounded-xl border border-line bg-surface-2 px-4 text-sm text-ink outline-none transition-[color,background-color,border-color,box-shadow] placeholder:text-faint focus:border-accent/70 focus:ring-2 focus:ring-accent/25";

export const fieldAreaClass =
  "w-full rounded-xl border border-line bg-surface-2 px-4 py-3 text-sm text-ink outline-none transition-[color,background-color,border-color,box-shadow] placeholder:text-faint focus:border-accent/70 focus:ring-2 focus:ring-accent/25";
