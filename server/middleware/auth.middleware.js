import jwt from "jsonwebtoken";
import User from "../models/User.js";
import UserSession from "../models/UserSession.js";

const ACTIVITY_TOUCH_MS = 5 * 60 * 1000;

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(
      decoded.id || decoded.userId || decoded._id
    ).select("-password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found",
      });
    }

    // Token versioning: a password change (or sign-out-everywhere) bumps the
    // user's version, which invalidates every token issued before it.
    const tokenVersion = Number(decoded.ver) || 0;
    if (tokenVersion !== (Number(user.tokenVersion) || 0)) {
      return res.status(401).json({
        success: false,
        message: "Session expired. Please sign in again.",
      });
    }

    // Per-device revocation. Legacy tokens without a session id keep working.
    if (decoded.sid) {
      const session = await UserSession.findOne({ sessionId: decoded.sid });

      if (
        !session ||
        session.status !== "active" ||
        session.expiresAt <= new Date() ||
        String(session.user) !== String(user._id)
      ) {
        return res.status(401).json({
          success: false,
          message: "This session has ended. Please sign in again.",
        });
      }

      req.session = session;

      // Keep "last active" fresh without writing on every request.
      if (Date.now() - new Date(session.lastActiveAt).getTime() > ACTIVITY_TOUCH_MS) {
        UserSession.updateOne(
          { _id: session._id },
          { $set: { lastActiveAt: new Date() } }
        ).catch(() => {});
      }
    }

    req.user = user;

    next();
  } catch (error) {
    console.error(error);

    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
};

export default authMiddleware;
