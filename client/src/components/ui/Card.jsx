import clsx from "clsx";
import { twMerge } from "tailwind-merge";

const variants = {
  default:
    "border border-line bg-surface-1/80 backdrop-blur-xl",

  elevated:
    "border border-line bg-surface-2/80 shadow-raised backdrop-blur-xl",

  outline:
    "border border-line bg-transparent",

  glass:
    "border border-line bg-white/[0.03] backdrop-blur-2xl",
};

const paddings = {
  none: "p-0",
  sm: "p-4",
  md: "p-6",
  lg: "p-8",
};

export default function Card({
  children,
  className = "",
  variant = "default",
  padding = "md",
  hover = false,
  ...props
}) {
  return (
    <div
      className={twMerge(
        clsx(
          "rounded-card transition-all duration-200",
          variants[variant] || variants.default,
          paddings[padding] || paddings.md,
          hover &&
            "hover:-translate-y-1 hover:border-accent/30 hover:shadow-raised",
          className
        )
      )}
      {...props}
    >
      {children}
    </div>
  );
}