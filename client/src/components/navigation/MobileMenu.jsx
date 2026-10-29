import { Menu, X } from "lucide-react";

export default function MobileMenu({
  open = false,
  onToggle,
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={open ? "Close menu" : "Open menu"}
      aria-expanded={open}
      className="
        inline-flex
        h-11
        w-11
        items-center
        justify-center
        rounded-xl
        border
        border-white/10
        bg-slate-900/80
        text-slate-300
        backdrop-blur-xl
        transition-all
        duration-200
        hover:border-cyan-400/30
        hover:text-white
        focus-visible:outline-none
        focus-visible:ring-2
        focus-visible:ring-cyan-400/60
        focus-visible:ring-offset-2
        focus-visible:ring-offset-slate-950
        lg:hidden
      "
    >
      {open ? <X size={20} /> : <Menu size={20} />}
    </button>
  );
}