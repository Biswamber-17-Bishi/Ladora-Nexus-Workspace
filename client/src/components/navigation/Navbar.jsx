import { useEffect, useState } from "react";
import { Menu } from "lucide-react";

import Container from "../ui/Container";
import NavLogo from "./NavLogo";
import DesktopMenu from "./DesktopMenu";
import MobileDrawer from "./MobileDrawer";

/**
 * Public-site navigation.
 * Sticky, responsive, with an accessible mobile drawer.
 */
export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Lock body scroll while the drawer is open
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header
      className={[
        "sticky top-0 z-50 w-full border-b transition-colors duration-300",
        scrolled
          ? "border-line bg-bg/85 backdrop-blur-xl"
          : "border-transparent bg-transparent",
      ].join(" ")}
    >
      <Container>
        <div className="flex h-16 items-center justify-between gap-4">
          <NavLogo size="sm" />

          <DesktopMenu />

          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-nav"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-line text-muted transition-colors hover:bg-surface-2 hover:text-ink lg:hidden"
          >
            <Menu size={20} />
          </button>
        </div>
      </Container>

      <MobileDrawer open={open} onClose={() => setOpen(false)} />
    </header>
  );
}
