import { Sparkles } from "lucide-react";

export default function Logo({
  size = "large",
  center = true,
}) {
  const titleSize =
    size === "small"
      ? "text-2xl"
      : "text-5xl";

  const subtitleSize =
    size === "small"
      ? "text-sm"
      : "text-base";

  return (
    <div className={center ? "text-center" : ""}>
      <div className="flex items-center justify-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-r from-blue-600 to-violet-600 shadow-lg shadow-blue-500/30">
          <Sparkles size={24} className="text-white" />
        </div>

        <h1
          className={`${titleSize} font-extrabold tracking-tight bg-gradient-to-r from-blue-400 via-cyan-300 to-violet-400 bg-clip-text text-transparent`}
        >
          Ladora Nexus
        </h1>
      </div>

      <p
        className={`mt-3 ${subtitleSize} text-slate-400`}
      >
        A Gateway to Innovation
      </p>
    </div>
  );
}