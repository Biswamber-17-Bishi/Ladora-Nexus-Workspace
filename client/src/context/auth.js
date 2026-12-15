import { createContext, useContext } from "react";

/**
 * Auth context object + consumer hook.
 *
 * Kept in a dedicated module (no components) so the provider file stays a
 * pure component module — which keeps React Fast Refresh happy.
 */
export const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);
