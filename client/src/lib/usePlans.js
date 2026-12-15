import { useEffect, useState } from "react";

import { getPlans } from "../services/billingService";

/** Loads the public plan catalog once per page. */
export default function usePlans() {
  const [catalog, setCatalog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;

    getPlans()
      .then((data) => {
        if (alive) setCatalog(data);
      })
      .catch((err) => {
        if (alive) setError(err.message || "Could not load plans.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, []);

  return { catalog, loading, error };
}
