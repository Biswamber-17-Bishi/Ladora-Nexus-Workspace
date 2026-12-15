import { useId } from "react";

/**
 * Animated 3D version of the Ladora Nexus mark (L + N ligature).
 *
 * The flat mark is extruded by stacking offset copies behind the front
 * strokes, then finished with a multi-colour gradient, a soft glow, a glossy
 * sheen and a slow float. CSS-only animation, disabled for reduced motion.
 */
export default function LogoMark3D({
  className = "",
  decorative = false,
  title = "Ladora Nexus",
}) {
  const rawId = useId();
  const uid = `logo3d-${rawId.replace(/[^a-zA-Z0-9]/g, "")}`;
  const id = (name) => `${uid}-${name}`;

  const paths = [
    { d: "M14 26.5 H6.5 V6.5", accent: false },
    { d: "M25.5 26.5 V6.5", accent: false },
    { d: "M6.5 6.5 L25.5 26.5", accent: true },
  ];

  const depths = [2.8, 2.05, 1.3];

  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      className={className}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : title}
      aria-hidden={decorative || undefined}
      focusable="false"
    >
      <defs>
        <linearGradient
          id={id("front")}
          x1="5"
          y1="5"
          x2="28"
          y2="28"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#93C5FD" />
          <stop offset="0.45" stopColor="#22D3EE" />
          <stop offset="1" stopColor="#A78BFA" />
        </linearGradient>

        <linearGradient
          id={id("accent")}
          x1="6"
          y1="6"
          x2="26"
          y2="27"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#67E8F9" />
          <stop offset="0.55" stopColor="#818CF8" />
          <stop offset="1" stopColor="#C084FC" />
        </linearGradient>

        <linearGradient
          id={id("depth")}
          x1="8"
          y1="30"
          x2="30"
          y2="6"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#1E3A8A" />
          <stop offset="1" stopColor="#4C1D95" />
        </linearGradient>

        <filter
          id={id("glow")}
          x="-60%"
          y="-60%"
          width="220%"
          height="220%"
        >
          <feGaussianBlur stdDeviation="1.7" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <style>{`
          .logo3d-float {
            animation: logo3d-float 5s ease-in-out infinite;
            transform-box: fill-box;
            transform-origin: center;
          }
          @keyframes logo3d-float {
            0%, 100% { transform: translateY(0) rotate(0deg); }
            50% { transform: translateY(-1.3px) rotate(-1.4deg); }
          }
          .logo3d-glow {
            animation: logo3d-glow 3.2s ease-in-out infinite;
            transform-box: fill-box;
            transform-origin: center;
          }
          @keyframes logo3d-glow {
            0%, 100% { opacity: 0.3; }
            50% { opacity: 0.75; }
          }
          .logo3d-sheen {
            animation: logo3d-sheen 4.6s ease-in-out infinite;
          }
          @keyframes logo3d-sheen {
            0%, 100% { opacity: 0.08; }
            50% { opacity: 0.55; }
          }
          @media (prefers-reduced-motion: reduce) {
            .logo3d-float, .logo3d-glow, .logo3d-sheen {
              animation: none !important;
            }
          }
        `}</style>
      </defs>

      <g transform="translate(3 3)" className="logo3d-float">
        {/* Extruded depth */}
        {depths.map((offset, depthIndex) => (
          <g
            key={offset}
            transform={`translate(${offset} ${offset})`}
            opacity={0.9 - depthIndex * 0.2}
          >
            {paths.map((path) => (
              <path
                key={path.d}
                d={path.d}
                stroke={`url(#${id("depth")})`}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
          </g>
        ))}

        {/* Glow behind the front strokes */}
        <g
          filter={`url(#${id("glow")})`}
          className="logo3d-glow"
          opacity="0.5"
        >
          {paths.map((path) => (
            <path
              key={path.d}
              d={path.d}
              stroke={`url(#${id(path.accent ? "accent" : "front")})`}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </g>

        {/* Front face */}
        {paths.map((path) => (
          <path
            key={path.d}
            d={path.d}
            stroke={`url(#${id(path.accent ? "accent" : "front")})`}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}

        {/* Glossy highlight along the diagonal */}
        <path
          d="M7.2 7.2 L14.5 14.5"
          stroke="#fff"
          strokeWidth="1.1"
          strokeLinecap="round"
          className="logo3d-sheen"
        />
      </g>
    </svg>
  );
}
