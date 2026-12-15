/**
 * The only user shape that may leave the server.
 * Password hashes, reset-token fields and lock-out counters stay private.
 */
export const publicUser = (user) => {
  if (!user) return null;

  return {
    id: String(user._id),
    fullName: user.fullName || "",
    email: user.email || "",
    phone: user.phone || "",
    bio: user.bio || "",
    country: user.country || "",
    timezone: user.timezone || "UTC",
    language: user.language || "en",
    currency: user.currency || "USD",
    website: user.website || "",
    avatar: user.avatar || "",
    role: user.role || "user",
    emailVerified: Boolean(user.emailVerified),
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    lastLoginAt: user.lastLoginAt,
    passwordChangedAt: user.passwordChangedAt,
  };
};
