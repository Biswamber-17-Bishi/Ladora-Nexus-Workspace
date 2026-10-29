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
  return (
    <Loader2
      size={sizes[size] || sizes.md}
      className={clsx(
        "animate-spin text-cyan-400",
        className
      )}
      aria-hidden="true"
    />
  );
}