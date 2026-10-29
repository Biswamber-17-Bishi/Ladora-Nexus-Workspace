import clsx from "clsx";

const variants = {
  default:
    "border border-white/10 bg-slate-900/70 backdrop-blur-xl",

  elevated:
    "border border-white/10 bg-slate-900/80 backdrop-blur-xl shadow-xl shadow-black/20",

  outline:
    "border border-white/10 bg-transparent",

  glass:
    "border border-white/10 bg-white/[0.03] backdrop-blur-2xl",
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
      className={clsx(
        "rounded-2xl transition-all duration-200",
        variants[variant] || variants.default,
        paddings[padding] || paddings.md,
        hover &&
          "hover:-translate-y-1 hover:border-cyan-400/20 hover:shadow-lg hover:shadow-cyan-500/10",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}