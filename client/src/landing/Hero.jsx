import HeroContent from "./hero/HeroContent";
import HeroPreview from "./hero/HeroPreview";

/**
 * Hero — balanced desktop split (content 7 / preview 5), stacks on mobile.
 */
export default function Hero() {
  return (
    <section id="product" className="relative overflow-hidden pt-16 sm:pt-20 lg:pt-24">
      {/* Ambient background (the page-wide aurora supplies the colour) */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              "linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)",
            backgroundSize: "48px 48px",
            maskImage: "radial-gradient(ellipse 80% 60% at 50% 0%, black, transparent)",
            WebkitMaskImage: "radial-gradient(ellipse 80% 60% at 50% 0%, black, transparent)",
          }}
        />
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-line to-transparent" />
      </div>

      <div className="ln-container">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <HeroContent />
          <HeroPreview />
        </div>
      </div>
    </section>
  );
}
