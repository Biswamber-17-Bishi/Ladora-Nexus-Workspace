import BASE_URL from "./api";
import { apiRequest } from "./http";

// ==========================
// Register User
// ==========================
export const registerUser = async (userData) => {
  const response = await fetch(`${BASE_URL}/auth/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(userData),
  });

  return await response.json();
};

// ==========================
// Login User
// ==========================
export const verifyLoginOtp = (payload) =>
  apiRequest("/auth/login/verify-otp", {
    method: "POST",
    body: payload,
    token: null,
  });

export const loginUser = async (userData) => {
  const response = await fetch(`${BASE_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(userData),
  });

  return await response.json();
};

// ==========================
// Get Logged-in User Profile
// ==========================
export const getProfile = async (token) => {
  const response = await fetch(`${BASE_URL}/users/profile`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return await response.json();
};

// ==========================
// OTP-verified registration
// ==========================
export const getOtpStatus = () =>
  apiRequest("/auth/otp/status", { token: null });

export const requestRegistrationOtp = (payload) =>
  apiRequest("/auth/otp/register/request", {
    method: "POST",
    body: payload,
    token: null,
  });

export const resendRegistrationOtp = (email) =>
  apiRequest("/auth/otp/register/resend", {
    method: "POST",
    body: { email },
    token: null,
  });

export const verifyRegistrationOtp = (payload) =>
  apiRequest("/auth/otp/register/verify", {
    method: "POST",
    body: payload,
    token: null,
  });

export const verifyPhoneOtp = (payload) =>
  apiRequest("/auth/otp/register/verify-phone", {
    method: "POST",
    body: payload,
    token: null,
  });

// ==========================
// Password recovery
// ==========================
export const forgotPassword = (email) =>
  apiRequest("/auth/forgot-password", {
    method: "POST",
    body: { email },
    token: null,
  });

export const resetPassword = (payload) =>
  apiRequest("/auth/reset-password", {
    method: "POST",
    body: payload,
    token: null,
  });

// ==========================
// Logout (audit trail; the token is dropped client-side)
// ==========================
export const logoutUser = () => apiRequest("/auth/logout", { method: "POST" });