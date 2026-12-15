import jwt from "jsonwebtoken";

/**
 * Sign a JWT for a user.
 *
 * `ver` mirrors User.tokenVersion. The auth middleware rejects tokens whose
 * version no longer matches, so a password change (or "sign out everywhere")
 * instantly invalidates every previously issued token.
 */
const generateToken = (userId, tokenVersion = 0) => {
  return jwt.sign(
    { id: userId, ver: Number(tokenVersion) || 0 },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    }
  );
};

export default generateToken;
