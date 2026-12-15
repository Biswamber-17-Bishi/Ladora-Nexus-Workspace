import jwt from "jsonwebtoken";

import User from "../models/User.js";
import Subscription from "../models/Subscription.js";

/**
 * Subscription entitlement gate for module APIs.
 *
 * It is a no-op unless SUBSCRIPTION_ENFORCEMENT is explicitly enabled, so
 * existing functionality keeps working until the rules are approved.
 *
 * When enabled:
 * - a user needs an active, unexpired subscription,
 * - administrators always keep access,
 * - missing/invalid tokens fall through to the route's own auth middleware,
 *   which returns the usual 401.
 */

const TRUTHY = new Set(["on", "true", "enabled", "1", "yes"]);

export const enforcementEnabled = () =>
  TRUTHY.has(String(process.env.SUBSCRIPTION_ENFORCEMENT || "off").toLowerCase());

export const getEntitlementFor = async (user) => {
  if (!user) return { active: false, admin: false, subscription: null };

  const subscription = await Subscription.findOne({
    user: user._id,
    status: "active",
    currentPeriodEnd: { $gt: new Date() },
  }).sort({ currentPeriodEnd: -1 });

  const admin = user.role === "admin";

  return { active: Boolean(subscription) || admin, admin, subscription };
};

const requireEntitlement = async (req, res, next) => {
  if (!enforcementEnabled()) return next();

  try {
    const header = req.headers.authorization || "";
    if (!header.startsWith("Bearer ")) return next();

    const decoded = jwt.verify(header.slice(7), process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("role");

    if (!user) return next();

    const { active } = await getEntitlementFor(user);

    if (!active) {
      return res.status(402).json({
        success: false,
        code: "SUBSCRIPTION_REQUIRED",
        message:
          "An active subscription is required to use this feature. Choose a plan from your account settings.",
      });
    }

    return next();
  } catch {
    // Invalid/expired token: let the route's auth middleware answer.
    return next();
  }
};

export default requireEntitlement;
