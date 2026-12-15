import {
  listSessions,
  revokeAllSessions,
  revokeSession,
} from "../services/session.service.js";
import { recordAudit } from "../utils/audit.js";

/**
 * Device/session management. Every query is scoped to req.user.id, so one
 * user can never see or revoke another user's sessions.
 */

const publicSession = (session) => ({
  id: session.sessionId,
  current: Boolean(session.current),
  device: session.device,
  browser: session.browser,
  os: session.os,
  ip: session.ip,
  location: session.location,
  createdAt: session.createdAt,
  lastActiveAt: session.lastActiveAt,
  expiresAt: session.expiresAt,
});

export const getSessions = async (req, res) => {
  try {
    const sessions = await listSessions(req.user.id, {
      currentSessionId: req.session?.sessionId || "",
    });

    return res.status(200).json({
      success: true,
      sessions: sessions.map(publicSession),
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

export const deleteSession = async (req, res) => {
  try {
    const { sessionId } = req.params;

    const revoked = await revokeSession({
      userId: req.user.id,
      sessionId,
    });

    if (!revoked) {
      return res
        .status(404)
        .json({ success: false, message: "Session not found." });
    }

    await recordAudit({
      userId: req.user.id,
      action: "session.revoked",
      category: "session",
      description: "Signed out a device",
      req,
      metadata: { sessionId },
    });

    return res.status(200).json({ success: true, message: "Device signed out." });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

export const deleteOtherSessions = async (req, res) => {
  try {
    const revoked = await revokeAllSessions({
      userId: req.user.id,
      exceptSessionId: req.session?.sessionId || "",
      reason: "Signed out from another device",
    });

    await recordAudit({
      userId: req.user.id,
      action: "session.revoked_others",
      category: "session",
      description: `Signed out ${revoked} other device(s)`,
      req,
    });

    return res.status(200).json({
      success: true,
      message: `Signed out ${revoked} other device(s).`,
      revoked,
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};
