import { motion } from "framer-motion";
import ladoraLogo from "../../assets/branding/ladora-nexus-logo.png";

const sizeMap = {
  xs: {
    logo: "h-8 w-8",
    title: "text-lg",
    tagline: "text-[11px]",
  },
  sm: {
    logo: "h-10 w-10",
    title: "text-xl",
    tagline: "text-xs",
  },
  md: {
    logo: "h-12 w-12",
    title: "text-2xl",
    tagline: "text-sm",
  },
  lg: {
    logo: "h-14 w-14",
    title: "text-3xl",
    tagline: "text-sm",
  },
  xl: {
    logo: "h-16 w-16",
    title: "text-4xl",
    tagline: "text-base",
  },
};

export default function Logo({
  size = "md",
  center = false,
  compact = false,
  clickable = false,
  showTagline = true,
  tagline = "A Gateway to Innovation",
  className = "",
}) {
  const current = sizeMap[size] || sizeMap.md;

  const Wrapper = clickable ? motion.button : motion.div;

  return (
    <Wrapper
      whileHover={{
        scale: 1.02,
      }}
      whileTap={{
        scale: 0.98,
      }}
      className={`
        flex items-center gap-4
        ${center ? "justify-center" : "justify-start"}
        ${className}
      `}
    >
      <div
        className={`
          ${current.logo}
          flex items-center justify-center
          rounded-2xl
          overflow-hidden
          border border-white/10
          bg-white/5
          backdrop-blur-xl
          shadow-lg
          shadow-cyan-500/10
          transition-all
          duration-300
        `}
      >
        <img
          src={ladoraLogo}
          alt="Ladora Nexus"
          className="h-full w-full object-contain"
        />
      </div>

      {!compact && (
        <div className="min-w-0">
          <h1
            className={`
              ${current.title}
              font-bold
              tracking-tight
              text-white
              leading-none
            `}
          >
            Ladora Nexus
          </h1>

          {showTagline && (
            <p
              className={`
                ${current.tagline}
                mt-1
                text-slate-400
              `}
            >
              {tagline}
            </p>
          )}
        </div>
      )}
    </Wrapper>
  );
}