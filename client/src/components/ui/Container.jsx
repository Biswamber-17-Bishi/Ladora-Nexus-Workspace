import clsx from "clsx";

const sizes = {
  sm: "max-w-4xl",
  md: "max-w-6xl",
  lg: "max-w-7xl",
  xl: "max-w-[1440px]",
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