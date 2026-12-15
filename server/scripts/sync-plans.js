import "dotenv/config";
import mongoose from "mongoose";

import { syncPlans } from "../services/subscription.service.js";
import { formatAmount } from "../config/plans.js";

/**
 * Persists the approved plan catalog into MongoDB.
 *
 * Usage:  node scripts/sync-plans.js [INR|USD]
 *
 * The prices always come from config/plans.js; this only stores a snapshot.
 */
const currency = String(process.argv[2] || "INR").toUpperCase();

await mongoose.connect(process.env.MONGODB_URI);

try {
  const plans = await syncPlans(currency);

  console.log(`Synced ${plans.length} ${currency} plan(s):`);
  for (const plan of plans) {
    console.log(
      `  ${plan.code.padEnd(20)} ${String(plan.months).padStart(2)} month(s)  ` +
        `base ${formatAmount(plan.baseAmountMinor, currency)}  ` +
        `final ${formatAmount(plan.finalAmountMinor, currency)}`
    );
  }
} finally {
  await mongoose.disconnect();
}
