import HeroContent from "./hero/HeroContent";
import HeroPreview from "./hero/HeroPreview";
import Section from "../components/ui/Section";

export default function Hero() {
  return (
    <Section
      className="relative overflow-hidden pt-28 lg:pt-36"
      spacing="xl"
    >
      {/* Background */}
      <div className="absolute inset-0 -z-10 overflow-hidden">
        {/* Primary glow */}
        <div className="absolute left-1/2 top-0 h-[32rem] w-[32rem] -translate-x-1/2 rounded-full bg-cyan-500/10 blur-3xl" />

        {/* Secondary glow */}
        <div className="absolute -left-40 bottom-0 h-80 w-80 rounded-full bg-blue-600/10 blur-3xl" />

        {/* Accent glow */}
        <div className="absolute -right-40 top-20 h-80 w-80 rounded-full bg-violet-600/10 blur-3xl" />

        {/* Grid pattern */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `
              linear-gradient(to right, white 1px, transparent 1px),
              linear-gradient(to bottom, white 1px, transparent 1px)
            `,
            backgroundSize: "48px 48px",
          }}
        />
      </div>

      {/* Hero Layout */}
      <div className="grid items-center gap-16 lg:grid-cols-2">
        <HeroContent />
        <HeroPreview />
      </div>
    </Section>
  );
}