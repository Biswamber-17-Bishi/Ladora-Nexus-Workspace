import {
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
    <>
      <Navbar />

      <main>
        <Hero />
        <Features />
        <Agents />
        <About />
        <TechStack />
        <Contact />
        <TeddyBanner />
      </main>

      <Footer />
    </>
  );
}