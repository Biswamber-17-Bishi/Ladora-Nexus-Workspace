import { LoaderCircle } from "lucide-react";

export default function LoadingSpinner({
  size = 24,
  text = "",
}) {
  return (
    <div className="flex items-center justify-center gap-3">
      <LoaderCircle
        size={size}
        className="animate-spin text-blue-500"
      />

      {text && (
        <span className="text-slate-300 font-medium">
          {text}
        </span>
      )}
    </div>
  );
}