import HeroContent from "./hero/HeroContent";
import HeroPreview from "./hero/HeroPreview";

export default function Hero() {
  return (
    <section
      id="home"
      className="relative flex min-h-screen items-center overflow-hidden pt-32"
    >
      {/* Background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -left-20 top-10 h-96 w-96 rounded-full bg-blue-600/20 blur-[140px]" />
        <div className="absolute -right-20 bottom-0 h-[30rem] w-[30rem] rounded-full bg-violet-600/20 blur-[160px]" />
      </div>

      {/* Main Content */}
      <div className="relative mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-16 px-6 lg:grid-cols-2 lg:px-16 xl:px-20">
        <HeroContent />
        <HeroPreview />
      </div>
    </section>
  );
}