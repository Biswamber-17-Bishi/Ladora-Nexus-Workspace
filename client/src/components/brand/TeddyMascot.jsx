import { useId } from "react";

/**
 * Multi-colour, 3D-styled, animated teddy robot carrying a "Project Work"
 * sign in its mouth.
 *
 * Self-contained SVG: gradients for depth, soft shadows, glowing eyes/core,
 * blinking, ear twitches, a gentle hover and a swaying sign. CSS-only
 * animation, disabled for reduced motion.
 */
export default function TeddyMascot({
  className = "",
  label = "PROJECT WORK",
  sublabel = "Ladora Nexus",
  animated = true,
}) {
  const rawId = useId();
  const uid = `home-teddy-${rawId.replace(/[^a-zA-Z0-9]/g, "")}`;
  const id = (name) => `${uid}-${name}`;

  return (
    <svg
      viewBox="0 0 170 150"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={["home-teddy", animated ? "" : "home-teddy-static", className]
        .filter(Boolean)
        .join(" ")}
      role="img"
      aria-label={`Teddy robot holding a sign that says ${label}`}
    >
      <defs>
        <linearGradient id={id("head")} x1="26" y1="18" x2="98" y2="84" gradientUnits="userSpaceOnUse">
          <stop stopColor="#C4B5FD" />
          <stop offset="0.45" stopColor="#8B5CF6" />
          <stop offset="1" stopColor="#5B21B6" />
        </linearGradient>

        <linearGradient id={id("ear")} x1="18" y1="16" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop stopColor="#A5F3FC" />
          <stop offset="0.5" stopColor="#22D3EE" />
          <stop offset="1" stopColor="#0E7490" />
        </linearGradient>

        <linearGradient id={id("earInner")} x1="24" y1="22" x2="38" y2="36" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FBCFE8" />
          <stop offset="1" stopColor="#F472B6" />
        </linearGradient>

        <linearGradient id={id("body")} x1="40" y1="78" x2="84" y2="116" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F0ABFC" />
          <stop offset="0.5" stopColor="#D946EF" />
          <stop offset="1" stopColor="#86198F" />
        </linearGradient>

        <linearGradient id={id("armWarm")} x1="18" y1="84" x2="34" y2="110" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FDBA74" />
          <stop offset="1" stopColor="#EA580C" />
        </linearGradient>

        <linearGradient id={id("armCool")} x1="88" y1="84" x2="104" y2="110" gradientUnits="userSpaceOnUse">
          <stop stopColor="#5EEAD4" />
          <stop offset="1" stopColor="#0D9488" />
        </linearGradient>

        <linearGradient id={id("foot")} x1="34" y1="106" x2="56" y2="120" gradientUnits="userSpaceOnUse">
          <stop stopColor="#A5B4FC" />
          <stop offset="1" stopColor="#4F46E5" />
        </linearGradient>

        <linearGradient id={id("screen")} x1="34" y1="33" x2="86" y2="68" gradientUnits="userSpaceOnUse">
          <stop stopColor="#111C34" />
          <stop offset="1" stopColor="#1E293B" />
        </linearGradient>

        <linearGradient id={id("eye")} x1="42" y1="44" x2="53" y2="54" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ECFEFF" />
          <stop offset="0.5" stopColor="#67E8F9" />
          <stop offset="1" stopColor="#06B6D4" />
        </linearGradient>

        <linearGradient id={id("nose")} x1="55" y1="57" x2="65" y2="64" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FDA4AF" />
          <stop offset="1" stopColor="#FB7185" />
        </linearGradient>

        <linearGradient id={id("paper")} x1="72" y1="78" x2="160" y2="126" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFDF5" />
          <stop offset="1" stopColor="#FEF3C7" />
        </linearGradient>

        <radialGradient id={id("core")} cx="0.35" cy="0.3" r="0.85">
          <stop stopColor="#FEF3C7" />
          <stop offset="0.5" stopColor="#FBBF24" />
          <stop offset="1" stopColor="#F97316" />
        </radialGradient>

        <radialGradient id={id("antenna")} cx="0.35" cy="0.3" r="0.85">
          <stop stopColor="#FEF9C3" />
          <stop offset="0.45" stopColor="#FDE047" />
          <stop offset="1" stopColor="#F59E0B" />
        </radialGradient>

        <filter id={id("glow")} x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="2.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <filter id={id("shadow")} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#1E1B4B" floodOpacity="0.45" />
        </filter>

        <style>{`
          .home-teddy-bob {
            animation: home-teddy-bob 3.4s ease-in-out infinite;
            transform-box: fill-box;
            transform-origin: center;
          }
          @keyframes home-teddy-bob {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-2.5px); }
          }
          .home-teddy-blink {
            animation: home-teddy-blink 5.4s ease-in-out infinite;
            transform-box: fill-box;
            transform-origin: center;
          }
          @keyframes home-teddy-blink {
            0%, 90%, 100% { transform: scaleY(1); }
            93%, 95% { transform: scaleY(0.08); }
          }
          .home-teddy-glow {
            animation: home-teddy-glow 2.4s ease-in-out infinite;
            transform-box: fill-box;
            transform-origin: center;
          }
          @keyframes home-teddy-glow {
            0%, 100% { opacity: 0.6; transform: scale(1); }
            50% { opacity: 1; transform: scale(1.2); }
          }
          .home-teddy-core {
            animation: home-teddy-core 2.2s ease-in-out infinite;
            transform-box: fill-box;
            transform-origin: center;
          }
          @keyframes home-teddy-core {
            0%, 100% { transform: scale(1); }
            50% { transform: scale(1.14); }
          }
          .home-teddy-ear-l {
            animation: home-teddy-ear-l 6s ease-in-out infinite;
            transform-box: fill-box;
            transform-origin: bottom right;
          }
          @keyframes home-teddy-ear-l {
            0%, 86%, 100% { transform: rotate(0deg); }
            90% { transform: rotate(-9deg); }
            94% { transform: rotate(5deg); }
          }
          .home-teddy-ear-r {
            animation: home-teddy-ear-r 6s ease-in-out infinite;
            animation-delay: 0.35s;
            transform-box: fill-box;
            transform-origin: bottom left;
          }
          @keyframes home-teddy-ear-r {
            0%, 86%, 100% { transform: rotate(0deg); }
            90% { transform: rotate(9deg); }
            94% { transform: rotate(-5deg); }
          }
          .home-teddy-sign {
            animation: home-teddy-sway 4.2s ease-in-out infinite;
            transform-box: fill-box;
            transform-origin: top left;
          }
          @keyframes home-teddy-sway {
            0%, 100% { transform: rotate(-6deg); }
            50% { transform: rotate(-1.5deg); }
          }
          .home-teddy-static * { animation: none !important; }
          @media (prefers-reduced-motion: reduce) {
            .home-teddy * { animation: none !important; }
          }
        `}</style>
      </defs>

      {/* Ground shadow */}
      <ellipse cx="66" cy="141" rx="38" ry="5" fill="#000" opacity="0.18" />

      <g transform="translate(6 10)">
        <g className="home-teddy-bob">
          {/* Antenna */}
          <line x1="60" y1="17" x2="60" y2="7" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
          <circle
            cx="60"
            cy="5"
            r="4.5"
            fill={`url(#${id("antenna")})`}
            filter={`url(#${id("glow")})`}
            className="home-teddy-glow"
          />
          <circle cx="60" cy="5" r="1.6" fill="#fff" opacity="0.85" />

          {/* Ears */}
          <g className="home-teddy-ear-l">
            <circle cx="30" cy="28" r="14" fill={`url(#${id("ear")})`} />
            <circle cx="30" cy="28" r="7.5" fill={`url(#${id("earInner")})`} />
            <circle cx="27" cy="24" r="2" fill="#fff" opacity="0.55" />
          </g>
          <g className="home-teddy-ear-r">
            <circle cx="90" cy="28" r="14" fill={`url(#${id("ear")})`} />
            <circle cx="90" cy="28" r="7.5" fill={`url(#${id("earInner")})`} />
            <circle cx="87" cy="24" r="2" fill="#fff" opacity="0.55" />
          </g>

          {/* Body */}
          <rect x="36" y="78" width="48" height="36" rx="17" fill={`url(#${id("body")})`} />
          <rect x="45" y="86" width="30" height="21" rx="10" fill="#0F172A" opacity="0.22" />
          <circle
            cx="60"
            cy="95"
            r="7.5"
            fill={`url(#${id("core")})`}
            filter={`url(#${id("glow")})`}
            className="home-teddy-core"
          />
          <circle cx="60" cy="95" r="3" fill="#fff" opacity="0.6" />

          {/* Arms */}
          <g>
            <rect
              x="17"
              y="82"
              width="17"
              height="27"
              rx="8.5"
              fill={`url(#${id("armWarm")})`}
              transform="rotate(14 25.5 95.5)"
            />
            <circle cx="24" cy="104" r="4.5" fill="#FDE68A" opacity="0.85" />
          </g>
          <g>
            <rect
              x="86"
              y="82"
              width="17"
              height="27"
              rx="8.5"
              fill={`url(#${id("armCool")})`}
              transform="rotate(-14 94.5 95.5)"
            />
            <circle cx="96" cy="104" r="4.5" fill="#CCFBF1" opacity="0.85" />
          </g>

          {/* Feet */}
          <ellipse cx="45" cy="112" rx="13" ry="7.5" fill={`url(#${id("foot")})`} />
          <ellipse cx="75" cy="112" rx="13" ry="7.5" fill={`url(#${id("foot")})`} />
          <ellipse cx="45" cy="112" rx="6" ry="3.4" fill="#FBCFE8" opacity="0.7" />
          <ellipse cx="75" cy="112" rx="6" ry="3.4" fill="#FBCFE8" opacity="0.7" />

          {/* Head */}
          <g filter={`url(#${id("shadow")})`}>
            <rect x="20" y="16" width="80" height="64" rx="27" fill={`url(#${id("head")})`} />
          </g>

          {/* 3D highlight on the head */}
          <ellipse
            cx="42"
            cy="32"
            rx="19"
            ry="10"
            fill="#fff"
            opacity="0.18"
            transform="rotate(-18 42 32)"
          />
          <path d="M50 22h20" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.25" />

          {/* Head bolts */}
          <circle cx="24" cy="50" r="2.5" fill="#DDD6FE" opacity="0.85" />
          <circle cx="96" cy="50" r="2.5" fill="#DDD6FE" opacity="0.85" />

          {/* Face screen */}
          <rect
            x="31"
            y="31"
            width="58"
            height="37"
            rx="16"
            fill={`url(#${id("screen")})`}
            stroke="#312E81"
            strokeWidth="1.5"
          />
          <rect x="35" y="35" width="50" height="18" rx="9" fill="#22D3EE" opacity="0.06" />

          {/* Eyes */}
          <g className="home-teddy-blink">
            <rect
              x="42"
              y="44"
              width="11"
              height="10"
              rx="5"
              fill={`url(#${id("eye")})`}
              filter={`url(#${id("glow")})`}
            />
            <rect
              x="67"
              y="44"
              width="11"
              height="10"
              rx="5"
              fill={`url(#${id("eye")})`}
              filter={`url(#${id("glow")})`}
            />
            <rect x="44.5" y="46" width="3" height="3" rx="1.5" fill="#fff" opacity="0.9" />
            <rect x="69.5" y="46" width="3" height="3" rx="1.5" fill="#fff" opacity="0.9" />
          </g>

          {/* Cheeks */}
          <circle cx="37" cy="59" r="4" fill="#F472B6" opacity="0.45" />
          <circle cx="83" cy="59" r="4" fill="#F472B6" opacity="0.45" />

          {/* Nose and mouth */}
          <rect x="55" y="57" width="10" height="7" rx="3.5" fill={`url(#${id("nose")})`} />
          <path
            d="M60 64v2M60 66c-1.5 2.2-3.8 2.7-5.6 1.4M60 66c1.5 2.2 3.8 2.7 5.6 1.4"
            stroke="#67E8F9"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </g>

        {/* Project Work sign held in the mouth */}
        <g className="home-teddy-sign">
          <path
            d="M60 66 Q63 73 73 79"
            stroke="#F472B6"
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
          />

          <rect
            x="72"
            y="78"
            width="88"
            height="48"
            rx="7"
            fill={`url(#${id("paper")})`}
            stroke="#E7C9A9"
            strokeWidth="1.5"
          />

          {/* Folded corner */}
          <path d="M148 78 h12 v12 z" fill="#FDE68A" opacity="0.85" />

          <text
            x="116"
            y="97"
            textAnchor="middle"
            fontSize="9"
            fontWeight="700"
            letterSpacing="1"
            fill="#334155"
            fontFamily="inherit"
          >
            {label}
          </text>
          <text
            x="116"
            y="108"
            textAnchor="middle"
            fontSize="6"
            fontWeight="500"
            letterSpacing="0.6"
            fill="#94A3B8"
            fontFamily="inherit"
          >
            {sublabel}
          </text>

          <rect x="88" y="113" width="34" height="2.5" rx="1.25" fill="#CBD5E1" />
          <rect x="88" y="118" width="24" height="2.5" rx="1.25" fill="#E2E8F0" />

          {/* Seal */}
          <circle cx="146" cy="114" r="7.5" fill="#FB7185" />
          <path
            d="M142.8 114 l2.3 2.3 4.1 -4.6"
            stroke="#fff"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </g>
      </g>
    </svg>
  );
}
