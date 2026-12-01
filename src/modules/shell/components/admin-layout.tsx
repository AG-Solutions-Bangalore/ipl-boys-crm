import { cn } from "cn";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "react-router-dom";
import { Outlet } from "react-router-dom";
import { Sidebar } from "@/modules/shell/components/sidebar";
import { Topbar } from "@/modules/shell/components/topbar";
import { AdminProvider, useAdminContext } from "@/modules/shell/context/admin-context";
import { FeedbackProvider } from "@/shared/context/feedback-context";

export function AdminLayout() {
  return (
    <FeedbackProvider>
      <AdminProvider>
        <AdminShell />
      </AdminProvider>
    </FeedbackProvider>
  );
}

function AdminShell() {
  const { profileId } = useAdminContext();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [collapsed, setCollapsed] = useState(false);
  const routeKey = `${profileId}:${location.pathname}`;

  useEffect(() => {
    // Keep cached data visible while the currently open route revalidates in the background.
    // Queries include the selected profile in their key, so data from another league is never
    // rendered for this one.
    void queryClient.refetchQueries({
      predicate: ({ queryKey }) => queryKey[0] === "rows",
      type: "active",
    });
  }, [queryClient, routeKey]);

  return (
    <div className={cn("app-shell", collapsed && "is-collapsed")}>
      <Sidebar collapsed={collapsed} onToggleCollapse={() => setCollapsed((c) => !c)} />
      <main className="main-panel">
        <Topbar />
        <section className="content">
          <Outlet />
        </section>
      </main>
    </div>
  );
}
