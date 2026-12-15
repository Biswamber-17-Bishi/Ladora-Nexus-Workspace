import jwt from "jsonwebtoken";
import User from "../models/User.js";

/**
 * Optional authentication for the public Laddlo guide.
 *
 * - A valid Bearer token attaches the user (so authenticated requests get
 *   per-user rate limits and personalised guidance).
 * - A missing, expired or malformed token is treated as a guest instead of a
 *   hard failure, because the assistant is also available on the landing page.
 *
 * This middleware is deliberately separate from authMiddleware so protected
 * product APIs keep their strict 401 behaviour.
 */
const optionalAuth = async (req, res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return next();
  }

  try {
    const decoded = jwt.verify(header.slice(7), process.env.JWT_SECRET);
    const user = await User.findById(
      decoded.id || decoded.userId || decoded._id
    ).select("-password");

    if (user) req.user = user;
  } catch {
    // Guest mode. Never turn a stale browser token into a failed request.
  }

  return next();
};

export default optionalAuth;
