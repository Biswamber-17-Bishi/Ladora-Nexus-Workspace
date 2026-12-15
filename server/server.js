import "dotenv/config";

import app from "./app.js";
import connectDB from "./config/db.js";
import { ensureDataAnalyzer } from "./services/dataAnalyzerProcess.service.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log("=================================");
      console.log("🚀 Ladora Nexus Backend Started");
      console.log(`🌐 Server: http://localhost:${PORT}`);
      console.log("🤖 Gemini AI: Ready");
      console.log("=================================");

      // Warm the local Python data engine in the background. The status
      // endpoint also retries, so a slow first boot never blocks the API.
      ensureDataAnalyzer({ waitMs: 0 }).catch((error) => {
        console.error("Data service auto-start failed:", error.message);
      });
    });
  } catch (error) {
    console.error("❌ Failed to start server:", error);
    process.exit(1);
  }
};

startServer();