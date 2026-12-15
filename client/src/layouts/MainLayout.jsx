import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";

import Sidebar from "../components/dashboard/Sidebar";
import Topbar from "../components/dashboard/Topbar";
import SubscriptionBanner from "../components/billing/SubscriptionBanner";

export default function MainLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // While the mobile drawer is open: lock background scroll and let Escape
  // dismiss it. Mirrors the public Navbar so behavior is predictable.
  useEffect(() => {
    if (!sidebarOpen) return;

    const onKey = (e) => {
      if (e.key === "Escape") setSidebarOpen(false);
    };

    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [sidebarOpen]);

  return (
    <div className="flex min-h-dvh bg-bg text-ink">
      {/* Desktop sidebar + mobile drawer */}
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Content column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onMenuClick={() => setSidebarOpen(true)} />

        <main className="flex-1 px-4 pb-10 pt-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-[1400px]">
            <SubscriptionBanner />
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
