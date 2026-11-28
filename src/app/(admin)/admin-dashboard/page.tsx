"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { AnalyticsPanel } from "@/components/admin/dashboard/AnalyticsPanel";
import { FinancePanel } from "@/components/admin/dashboard/FinancePanel";
import { OpsQueue, type OpsMetric } from "@/components/admin/dashboard/OpsQueue";
import { RecentOrders } from "@/components/admin/dashboard/RecentOrders";
import { SideRail, type PriorityRow } from "@/components/admin/dashboard/SideRail";
import { useNow } from "@/hooks";
import { useApiList } from "@/hooks/useApiList";
import { buildAgenda, buildAttention, dashboardDateLabel, financeSummary } from "@/lib/dashboard";
import { countByStatus, countLateOrders, ordersHref } from "@/lib/orders";
import type { Catering, MenuItem, Order, Reservation } from "@/types";

export default function DashboardPage() {
  const router = useRouter();
  const { items: orders } = useApiList<Order>("/api/orders");
  const { items: menus } = useApiList<MenuItem>("/api/menu");
  const { items: reservations } = useApiList<Reservation>("/api/reservations");
  const { items: catering } = useApiList<Catering>("/api/catering");
  const now = useNow(60000);
  const late = now === null ? 0 : countLateOrders(orders, now);

  const nowDate = useMemo(() => new Date(now ?? 0), [now]);
  const attention = useMemo(
    () => (now === null ? [] : buildAttention(menus, reservations, catering, nowDate)),
    [now, nowDate, menus, reservations, catering],
  );
  const agenda = useMemo(
    () => (now === null ? [] : buildAgenda(reservations, catering, nowDate)),
    [now, nowDate, reservations, catering],
  );
  const finance = useMemo(() => financeSummary(orders, nowDate), [orders, nowDate]);

  const priorities: PriorityRow[] = [
    ...(late
      ? [{
          key: "late",
          title: `${late} pesanan terlambat`,
          hint: "Lewati estimasi waktu",
          tone: "danger" as const,
          onClick: () => router.push(ordersHref("Diproses")),
        }]
      : []),
    ...attention.map((item) => ({
      key: item.key,
      title: item.title,
      hint: item.hint,
      tone: "warning" as const,
      onClick: () => router.push(item.href),
    })),
  ];

  const metrics: OpsMetric[] = [
    { key: "attention", value: priorities.length, title: "Perlu dicek", hint: "butuh tindakan", tone: "alert", onClick: () => router.push(ordersHref("Diproses")) },
    { key: "baru", value: countByStatus(orders, "Baru"), title: "Baru", hint: "belum diproses", onClick: () => router.push(ordersHref("Baru")) },
    { key: "diproses", value: countByStatus(orders, "Diproses"), title: "Diproses", hint: "di dapur", onClick: () => router.push(ordersHref("Diproses")) },
    { key: "siap", value: countByStatus(orders, "Siap"), title: "Siap", hint: "untuk disajikan", onClick: () => router.push(ordersHref("Siap")) },
    { key: "late", value: late, title: "Terlambat", hint: "lewati estimasi", tone: "danger", onClick: () => router.push(ordersHref("Diproses")) },
  ];

  return (
    <main id="page-dashboard" className="page-shell dashboard-unslopped d-flex w-100 flex-column">
      <OpsQueue dateLabel={dashboardDateLabel(now)} metrics={metrics} />

      <div className="dashboard-work-grid">
        <RecentOrders orders={orders} onOpenAll={() => router.push(ordersHref())} />
        <SideRail priorities={priorities} agenda={agenda} onOpenAgenda={(item) => router.push(item.href)} />
      </div>

      <div className="dashboard-analysis-grid">
        <AnalyticsPanel orders={orders} />
        <FinancePanel summary={finance} />
      </div>
    </main>
  );
}
