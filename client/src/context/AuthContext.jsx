import { useEffect, useState } from "react";
import { getProfile, logoutUser } from "../services/authService";
import { AuthContext } from "./auth";

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // ==========================
  // Check Login
  // ==========================
  useEffect(() => {
    const checkUser = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        setLoading(false);
        return;
      }

      const data = await getProfile(token);

      if (data.success) {
        setUser(data.user);
      } else {
        localStorage.removeItem("token");
      }

      setLoading(false);
    };

    checkUser();
  }, []);

  // ==========================
  // Login
  // ==========================
  const login = (token, userData) => {
    localStorage.setItem("token", token);
    setUser(userData);
  };

  // Merge server-returned profile changes into the cached user.
  const updateUser = (patch) => {
    setUser((current) => (current ? { ...current, ...patch } : current));
  };

  // ==========================
  // Logout
  // ==========================
  const logout = () => {
    // Best effort audit entry; never block the UI on it.
    logoutUser().catch(() => {});
    localStorage.removeItem("token");
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
