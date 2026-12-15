import React from "react";
import ReactDOM from "react-dom/client";
import { Toaster } from "react-hot-toast";
import { MotionConfig } from "framer-motion";

// Inter (self-hosted via @fontsource) — weights used by the design system
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/inter/800.css";

import "./styles/global.css";

import App from "./App";
import { AuthProvider } from "./context/AuthContext";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <AuthProvider>
      {/* Respect the user's OS "reduce motion" setting for all JS-driven
          Framer animations (CSS transitions are handled in global.css). */}
      <MotionConfig reducedMotion="user">
        <App />

        <Toaster
          position="top-right"
          reverseOrder={false}
          toastOptions={{
            duration: 3000,
            style: {
              background: "#151d2d",
              color: "#f9fafb",
              border: "1px solid #273244",
              borderRadius: "12px",
            },
            success: {
              iconTheme: {
                primary: "#22c55e",
                secondary: "#ffffff",
              },
            },
            error: {
              iconTheme: {
                primary: "#ef4444",
                secondary: "#ffffff",
              },
            },
          }}
        />
      </MotionConfig>
    </AuthProvider>
  </React.StrictMode>
);
