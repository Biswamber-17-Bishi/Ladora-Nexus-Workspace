import TeddyMascot from "../components/brand/TeddyMascot";

/**
 * Home-page mascot strip: Laddlo's teddy robot carrying the project work.
 */
export default function TeddyBanner() {
  return (
    <section
      id="mascot"
      aria-label="Laddlo project mascot"
      className="relative overflow-hidden border-t border-line-soft py-16 sm:py-20"
    >
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
      >
        <div className="absolute bottom-0 left-1/2 h-[260px] w-[520px] -translate-x-1/2 rounded-full bg-cyan/10 blur-[110px]" />
      </div>

      <div className="ln-container relative">
        <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
          <TeddyMascot className="w-[280px] sm:w-[340px]" />

          <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-faint">
            Your project companion
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Project work, carried with care.
          </h2>
          <p className="mt-2 max-w-md text-sm leading-6 text-muted">
            Laddlo&apos;s teddy keeps your work close while you chat, clean data
            and build.
          </p>
        </div>
      </div>
    </section>
  );
}
