export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;
export const BCRYPT_ROUNDS = 12;

/**
 * Shared password policy. Returns an error message or null when valid.
 * The same rules are mirrored in the client strength meter.
 */
export const validatePassword = (password, { email } = {}) => {
  const value = String(password ?? "");

  if (value.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters long.`;
  }

  if (value.length > PASSWORD_MAX_LENGTH) {
    return `Password must be at most ${PASSWORD_MAX_LENGTH} characters long.`;
  }

  if (!/[a-zA-Z]/.test(value) || !/[0-9]/.test(value)) {
    return "Password must include at least one letter and one number.";
  }

  if (email) {
    const localPart = String(email).split("@")[0]?.toLowerCase();
    if (localPart && localPart.length >= 3 && value.toLowerCase().includes(localPart)) {
      return "Password should not contain your email address.";
    }
  }

  return null;
};
