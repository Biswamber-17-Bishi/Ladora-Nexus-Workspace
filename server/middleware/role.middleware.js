/**
 * Role gate for administrative endpoints. Must run after authMiddleware,
 * which loads req.user (without the password).
 */
export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: "You do not have permission to do that.",
    });
  }

  next();
};
