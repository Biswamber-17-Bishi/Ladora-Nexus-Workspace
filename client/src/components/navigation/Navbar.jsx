import { useState } from "react";
import Container from "../ui/Container";
import NavLogo from "./NavLogo";
import DesktopMenu from "./DesktopMenu";
import MobileMenu from "./MobileMenu";
import MobileDrawer from "./MobileDrawer";

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-white/10 bg-slate-950/80 backdrop-blur-xl">
        <Container>
          <div className="flex h-16 items-center justify-between">
            {/* Brand */}
            <NavLogo />

            {/* Desktop Navigation */}
            <DesktopMenu />

            {/* Mobile Menu Button */}
            <MobileMenu
              open={mobileOpen}
              onToggle={() => setMobileOpen((prev) => !prev)}
            />
          </div>
        </Container>
      </header>

      {/* Mobile Drawer */}
      <MobileDrawer
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
      />
    </>
  );
}