import {
  AuroraBackground,
  Navbar,
  Hero,
  Features,
  Agents,
  About,
  TechStack,
  Contact,
  TeddyBanner,
  Footer,
} from "../../landing";

export default function LandingPage() {
  return (
    <div className="relative isolate overflow-x-clip">
      <AuroraBackground />

      <Navbar />

      <main className="relative">
        <Hero />
        <Features />
        <Agents />
        <About />
        <TechStack />
        <Contact />
        <TeddyBanner />
      </main>

      <Footer />
    </div>
  );
}