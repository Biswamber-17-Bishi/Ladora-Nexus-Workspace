/**
 * Ambient multi-colour background for the public marketing pages.
 *
 * Layered radial glows drift slowly over the dark base, with a masked grid
 * and a vignette so the colour stays atmospheric instead of competing with
 * the content. Purely decorative; disabled for reduced motion (see
 * global.css).
 */
export default function AuroraBackground() {
  return (
    <div
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      aria-hidden="true"
    >
      {/* Multi-colour aurora */}
      <div className="ln-aurora-a absolute -top-48 left-[6%] h-[40rem] w-[40rem] rounded-full bg-accent/15 blur-[140px]" />
      <div className="ln-aurora-b absolute -top-24 right-[-12%] h-[36rem] w-[36rem] rounded-full bg-cyan/10 blur-[140px]" />
      <div className="ln-aurora-c absolute left-[-14%] top-[38%] h-[34rem] w-[34rem] rounded-full bg-violet-500/10 blur-[140px]" />
      <div className="ln-aurora-b absolute right-[8%] top-[62%] h-[30rem] w-[30rem] rounded-full bg-pink-500/10 blur-[140px]" />
      <div className="ln-aurora-a absolute bottom-[-12%] left-[30%] h-[32rem] w-[32rem] rounded-full bg-amber-400/5 blur-[140px]" />

      {/* Masked grid */}
      <div
        className="absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            "linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage:
            "radial-gradient(ellipse 90% 70% at 50% 20%, black, transparent)",
          WebkitMaskImage:
            "radial-gradient(ellipse 90% 70% at 50% 20%, black, transparent)",
        }}
      />

      {/* Vignette keeps the edges calm and the text readable */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,transparent_0%,rgba(7,11,23,0.55)_65%,#070b17_100%)]" />
    </div>
  );
}
