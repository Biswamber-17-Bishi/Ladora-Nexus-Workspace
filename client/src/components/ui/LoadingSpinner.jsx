import { Loader2 } from "lucide-react";
import clsx from "clsx";

const sizes = {
  sm: 16,
  md: 20,
  lg: 28,
  xl: 36,
};

export default function LoadingSpinner({
  size = "md",
  className = "",
}) {
  const px = typeof size === "number" ? size : sizes[size] || sizes.md;

  return (
    <Loader2
      size={px}
      className={clsx(
        "animate-spin text-cyan",
        className
      )}
      aria-hidden="true"
    />
  );
}
