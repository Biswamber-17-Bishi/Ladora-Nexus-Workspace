import dotenv from "dotenv";
dotenv.config();

console.log("Mongo URI:", process.env.MONGODB_URI);

import app from "./app.js";
import connectDB from "./config/db.js";

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on ${PORT}`);
  });
});