import clsx from "clsx";

// Canonical content widths (px) — keep in sync with .ln-container in global.css
const sizes = {
  sm: "max-w-4xl",
  md: "max-w-5xl",
  lg: "max-w-[76rem]",
  xl: "max-w-[80rem]",
  full: "max-w-none",
};

export default function Container({
  children,
  size = "lg",
  className = "",
}) {
  return (
    <div
      className={clsx(
        "mx-auto w-full px-4 sm:px-6 lg:px-8",
        sizes[size] || sizes.lg,
        className
      )}
    >
      {children}
    </div>
  );
}