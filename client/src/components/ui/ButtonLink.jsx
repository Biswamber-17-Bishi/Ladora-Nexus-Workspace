import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { twMerge } from "tailwind-merge";

import { buttonClasses } from "./buttonStyles";
import LoadingSpinner from "./LoadingSpinner";

const MotionLink = motion.create(Link);

/**
 * A link that looks (and feels) exactly like a Button.
 *
 * Use this instead of wrapping <Button> in <Link>: nesting a <button> inside
 * an <a> is invalid HTML and creates two tab stops for a single action.
 */
export default function ButtonLink({
  to,
  children,
  variant = "primary",
  size = "md",
  fullWidth = false,
  leftIcon,
  rightIcon,
  loading = false,
  className = "",
  ...props
}) {
  const classes = buttonClasses({ variant, size, fullWidth, className });

  const content = loading ? (
    <LoadingSpinner size={18} />
  ) : (
    <>
      {leftIcon && <span className="flex items-center">{leftIcon}</span>}
      <span>{children}</span>
      {rightIcon && <span className="flex items-center">{rightIcon}</span>}
    </>
  );

  if (loading) {
    return (
      <span
        aria-busy="true"
        className={twMerge(classes, "pointer-events-none opacity-70")}
      >
        {content}
      </span>
    );
  }

  return (
    <MotionLink
      to={to}
      whileHover={{ scale: 1.015 }}
      whileTap={{ scale: 0.97 }}
      transition={{ type: "spring", bounce: 0, duration: 0.28 }}
      className={classes}
      {...props}
    >
      {content}
    </MotionLink>
  );
}
