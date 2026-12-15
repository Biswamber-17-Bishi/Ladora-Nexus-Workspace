import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Dev server config. `host: true` keeps the app reachable on 127.0.0.1 and
// from other devices, not only the IPv6 loopback.
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  server: {
    // Listen on every interface (IPv4 + LAN) instead of only the IPv6
    // loopback, so http://127.0.0.1:5173 and other devices can reach the app.
    host: true,
    port: 5173,
  },
});