import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Sparkles } from "lucide-react";

import { getEntitlement } from "../../services/billingService";

/**
 * Shown only when the server has subscription enforcement enabled AND the
 * account has no active plan. With enforcement off (the default) it renders
 * nothing, so the dashboard looks exactly as before.
 */
export default function SubscriptionBanner() {
  const [state, setState] = useState(null);

  useEffect(() => {
    let alive = true;

    getEntitlement()
      .then((data) => {
        if (alive) setState(data);
      })
      .catch(() => {});

    return () => {
      alive = false;
    };
  }, []);

  if (!state?.enforcement || state.active) return null;

  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/25 bg-amber-400/10 px-4 py-3 text-xs text-amber-100">
      <p className="flex items-center gap-2">
        <Sparkles size={14} />
        Your subscription is not active. Some modules are locked until you
        choose a plan.
      </p>

      <div className="flex flex-wrap gap-2">
        <Link
          to="/pricing"
          className="rounded-lg border border-amber-400/30 px-2.5 py-1.5 font-medium transition-colors hover:bg-amber-400/15"
        >
          See plans
        </Link>
        <Link
          to="/dashboard/profile?tab=billing"
          className="rounded-lg bg-amber-400/15 px-2.5 py-1.5 font-medium transition-colors hover:bg-amber-400/25"
        >
          Manage subscription
        </Link>
      </div>
    </div>
  );
}
