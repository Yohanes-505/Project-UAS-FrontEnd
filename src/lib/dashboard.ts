import { byDateTime, dotTime, formatBookingDate } from "@/lib/booking";
import { todayISO } from "@/lib/format";
import { LOW_STOCK_LIMIT } from "@/lib/menu";
import { orderTimestamp } from "@/lib/orders";
import { reportByChannel, reportOrders, reportRupiah, reportSum } from "@/lib/report";
import type { AgendaItem } from "@/data/dashboard";
import type { AppNotification, Catering, MenuItem, Order, Reservation } from "@/types";

/**
 * Semua angka di Dashboard dihitung di sini dari data backend
 * (pesanan, menu, reservasi, katering). Tidak ada angka karangan.
 */

const startOfMonth = (d: Date, offset = 0) => new Date(d.getFullYear(), d.getMonth() + offset, 1);
const endOfMonth = (d: Date, offset = 0) => new Date(d.getFullYear(), d.getMonth() + offset + 1, 0, 23, 59, 59, 999);

/** "Sabtu, 28 Nov 2026" dari jam sekarang (bukan dari pesanan terakhir). */
export function dashboardDateLabel(now: number | null): string {
  if (now === null) return "";
  const d = new Date(now);
  const weekday = new Intl.DateTimeFormat("id-ID", { weekday: "long" }).format(d);
  const rest = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric" }).format(d);
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)}, ${rest}`;
}

/* ---------- Panel pendapatan ---------- */
export interface FinanceSummary {
  revenue: string;
  targetLabel: string;
  targetPercent: number;
  channels: Array<{ name: string; amount: string; share: string }>;
  performance: Array<{ label: string; value: string; danger: boolean }>;
}

export function financeSummary(orders: Order[], now: Date): FinanceSummary {
  const cur = reportOrders(orders, startOfMonth(now), endOfMonth(now), "Semua");
  const prev = reportOrders(orders, startOfMonth(now, -1), endOfMonth(now, -1), "Semua");
  const sum = reportSum(cur);
  const prevSum = reportSum(prev);

  const percentOfPrev = prevSum.revenue ? Math.round((sum.revenue / prevSum.revenue) * 100) : 0;
  const channelRows = reportByChannel(cur).filter((c) => c.revenue > 0);
  const total = channelRows.reduce((s, c) => s + c.revenue, 0);

  return {
    revenue: reportRupiah(sum.revenue, true),
    targetLabel: prevSum.revenue
      ? `${percentOfPrev}% dari pendapatan bulan lalu (${reportRupiah(prevSum.revenue, true)})`
      : "Belum ada data bulan lalu sebagai pembanding",
    targetPercent: Math.min(100, percentOfPrev),
    channels: channelRows.map((c) => ({
      name: c.name,
      amount: reportRupiah(c.revenue, true),
      share: `${total ? Math.round((c.revenue / total) * 100) : 0}%`,
    })),
    performance: [
      { label: "Selesai", value: `${Math.round(sum.completion * 100)}%`, danger: false },
      { label: "Rata-rata/pesanan", value: reportRupiah(sum.aov, true), danger: false },
      { label: "Dibatalkan", value: `${cur.length ? Math.round((sum.cancelled / cur.length) * 100) : 0}%`, danger: true },
    ],
  };
}

/* ---------- Grafik tren pesanan ---------- */
export interface OrderTrend {
  main: Array<number | null>;
  comp: Array<number | null>;
  max: number;
  total: number;
  growth: string;
  label: string;
  mainLabels: string[];
  compLabels: string[];
}

function dailyCounts(orders: Order[], from: Date, to: Date, today: Date, size: number): Array<number | null> {
  const counts: Array<number | null> = Array.from({ length: size }, (_, i) => {
    const day = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i);
    return day > today ? null : 0;
  });
  for (const o of reportOrders(orders, from, to, "Semua")) {
    if (o.status === "Dibatalkan") continue;
    const ts = orderTimestamp(o);
    if (!ts) continue;
    const idx = ts.getDate() - 1;
    if (idx >= 0 && idx < size && counts[idx] !== null) counts[idx] = (counts[idx] as number) + 1;
  }
  return counts;
}

const dayLabel = (base: Date, i: number) =>
  new Date(base.getFullYear(), base.getMonth(), i + 1).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

/** which: 0 = bulan ini, 1 = bulan lalu. Pembanding = satu bulan sebelum yang dipilih. */
export function orderTrend(orders: Order[], now: Date, monthsBack: 0 | 1): OrderTrend {
  const base = startOfMonth(now, -monthsBack);
  const prevBase = startOfMonth(now, -monthsBack - 1);
  const size = endOfMonth(base).getDate();
  const main = dailyCounts(orders, base, endOfMonth(base), now, size);
  const comp = dailyCounts(orders, prevBase, endOfMonth(prevBase), now, size).map((v, i) =>
    i < endOfMonth(prevBase).getDate() ? v : null,
  );
  const total = main.reduce<number>((s, v) => s + (v ?? 0), 0);
  const prevTotal = comp.reduce<number>((s, v) => s + (v ?? 0), 0);
  const peak = Math.max(0, ...main.map((v) => v ?? 0), ...comp.map((v) => v ?? 0));

  let growth = "Belum ada data pembanding";
  if (prevTotal) {
    const pct = Math.round(((total - prevTotal) / prevTotal) * 100);
    growth = `${pct >= 0 ? "+" : "-"}${Math.abs(pct)}% vs bulan sebelumnya`;
  }
  return {
    main,
    comp,
    max: peak <= 5 ? 5 : Math.ceil(peak / 5) * 5,
    total,
    growth,
    label: monthsBack === 0 ? "pesanan bulan ini" : "pesanan bulan lalu",
    mainLabels: main.map((_, i) => dayLabel(base, i)),
    compLabels: comp.map((_, i) => dayLabel(prevBase, i)),
  };
}

/* ---------- Perlu dicek ---------- */
export interface AttentionRow { key: string; title: string; hint: string; href: string }

export function buildAttention(menus: MenuItem[], reservations: Reservation[], catering: Catering[], now: Date): AttentionRow[] {
  const today = todayISO(now);
  const rows: AttentionRow[] = [];

  const soldOut = menus.filter((m) => m.stock <= 0);
  if (soldOut.length) {
    rows.push({
      key: "sold-out",
      title: soldOut.length === 1 ? `${soldOut[0].name} stok habis` : `${soldOut.length} menu stok habis`,
      hint: soldOut.length === 1 ? "Isi stok agar bisa dipesan" : soldOut.slice(0, 2).map((m) => m.name).join(", "),
      href: "/admin-dashboard/menu",
    });
  }
  const low = menus.filter((m) => m.available && m.stock > 0 && m.stock <= LOW_STOCK_LIMIT);
  if (low.length) {
    rows.push({
      key: "low-stock",
      title: low.length === 1 ? `${low[0].name} tinggal ${low[0].stock} porsi` : `${low.length} menu stoknya menipis`,
      hint: low.length === 1 ? "Stok perlu diperiksa" : low.slice(0, 2).map((m) => `${m.name} (${m.stock})`).join(", "),
      href: "/admin-dashboard/menu",
    });
  }

  const pendingRs = reservations.filter((r) => r.status === "Menunggu" && r.date >= today).sort(byDateTime);
  if (pendingRs.length) {
    const r = pendingRs[0];
    rows.push({
      key: "pending-reservation",
      title: pendingRs.length === 1 ? `Reservasi ${dotTime(r.time)} pending` : `${pendingRs.length} reservasi menunggu konfirmasi`,
      hint: `${r.customer} · ${r.pax} pax${r.table ? ` · Meja ${r.table}` : ""}`,
      href: "/admin-dashboard/reservasi",
    });
  }

  const pendingCt = catering.filter((c) => (c.status === "Menunggu" || c.status === "Penawaran") && c.date >= today).sort(byDateTime);
  if (pendingCt.length) {
    const c = pendingCt[0];
    rows.push({
      key: "pending-catering",
      title: pendingCt.length === 1 ? "1 katering belum dikonfirmasi" : `${pendingCt.length} katering belum dikonfirmasi`,
      hint: `${c.customer} · ${c.pax} pax · ${formatBookingDate(c.date, true)}`,
      href: "/admin-dashboard/katering",
    });
  }
  return rows;
}

/* ---------- Agenda berikutnya ---------- */
export function buildAgenda(reservations: Reservation[], catering: Catering[], now: Date, limit = 3): AgendaItem[] {
  const today = todayISO(now);
  const tomorrow = todayISO(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
  const nowTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const upcoming = (date: string, time: string) => date > today || (date === today && time >= nowTime);

  const all = [
    ...reservations
      .filter((r) => (r.status === "Menunggu" || r.status === "Dikonfirmasi") && upcoming(r.date, r.time))
      .map((r) => ({ date: r.date, time: r.time, name: r.customer, kind: "Reservasi", pax: r.pax, href: "/admin-dashboard/reservasi" })),
    ...catering
      .filter((c) => c.status !== "Dibatalkan" && c.status !== "Selesai" && upcoming(c.date, c.time))
      .map((c) => ({ date: c.date, time: c.time, name: c.customer, kind: "Katering", pax: c.pax, href: "/admin-dashboard/katering" })),
  ].sort(byDateTime);

  return all.slice(0, limit).map((e) => {
    const isToday = e.date === today;
    return {
      time: isToday ? e.time : e.date === tomorrow ? "Besok" : formatBookingDate(e.date, true),
      name: e.name,
      detail: isToday ? `${e.kind} · ${e.pax} pax` : `${e.kind} · ${e.time} · ${e.pax} pax`,
      href: e.href,
    };
  });
}

/* ---------- Notifikasi ---------- */
function ago(ts: Date | null, now: Date): string {
  if (!ts) return "";
  const min = Math.floor((now.getTime() - ts.getTime()) / 60000);
  if (min < 1) return "Baru saja";
  if (min < 60) return `${min} mnt lalu`;
  if (min < 24 * 60) return `${Math.floor(min / 60)} jam lalu`;
  return `${Math.floor(min / (24 * 60))} hari lalu`;
}

const ORDER_TITLE: Record<string, string> = {
  Baru: "Pesanan baru masuk",
  Diproses: "Pesanan sedang diproses",
  Siap: "Pesanan siap disajikan",
  Selesai: "Pesanan selesai",
  Dibatalkan: "Pesanan dibatalkan",
};
const ORDER_COLOR: Record<string, string> = { Baru: "#8b1e1e", Selesai: "#2f5d3a", Dibatalkan: "#6b6b6b" };

export function buildNotifications(
  orders: Order[],
  menus: MenuItem[],
  reservations: Reservation[],
  catering: Catering[],
  now: Date,
): AppNotification[] {
  const recent = orders
    .map((o) => ({ o, ts: orderTimestamp(o) }))
    .sort((a, b) => (b.ts?.getTime() ?? 0) - (a.ts?.getTime() ?? 0))
    .slice(0, 4)
    .map(({ o, ts }) => ({
      title: ORDER_TITLE[o.status] ?? `Pesanan ${o.status}`,
      detail: `${o.id} · ${o.customer} · ${o.total}`,
      time: ago(ts, now),
      color: ORDER_COLOR[o.status] ?? "#3b1f14",
    }));
  const alerts = buildAttention(menus, reservations, catering, now).map((a) => ({
    title: a.title,
    detail: a.hint,
    time: "Perlu dicek",
    color: a.key.includes("stock") || a.key === "sold-out" ? "#f2a93b" : "#3b1f14",
  }));
  return [...alerts, ...recent];
}
