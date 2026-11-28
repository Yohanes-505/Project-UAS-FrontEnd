"use client";

import { useMemo, useState } from "react";
import { FilterDropdown } from "@/components/ui/FilterDropdown";
import { LineChart } from "@/components/ui/LineChart";
import { DROPDOWN_OPTIONS } from "@/data/dropdown-options";
import { orderTrend } from "@/lib/dashboard";
import type { Order } from "@/types";

/** Panel "Tren Pesanan": jumlah pesanan per hari (tanpa yang dibatalkan), dibanding bulan sebelumnya. */
export function AnalyticsPanel({ orders }: { orders: Order[] }) {
  const [month, setMonth] = useState("Bulan ini");
  const trend = useMemo(() => orderTrend(orders, new Date(), month === "Bulan lalu" ? 1 : 0), [orders, month]);

  const yTicks = Array.from({ length: 6 }, (_, k) => {
    const value = (trend.max / 5) * k;
    return { value, label: String(value) };
  });
  const n = trend.main.length;
  const xLabels = trend.main
    .map((_, index) => ({ index, label: String(index + 1).padStart(2, "0") }))
    .filter(({ index }) => (index % 3 === 0 && n - 1 - index >= 2) || index === n - 1);

  const tip = (labels: string[], values: Array<number | null>) => (i: number) => ({
    time: labels[i] ?? "",
    value: values[i] === null || values[i] === undefined ? "-" : `${values[i]} pesanan`,
  });

  return (
    <section
      className="analytics-panel work-surface reveal"
      style={{ animationDelay: "120ms", display: "flex", flexDirection: "column" }}
    >
      <div className="work-surface-head analytics-head">
        <div>
          <h2>Tren Pesanan</h2>
          <div className="analytics-inline-metrics">
            <strong>{trend.total.toLocaleString("id-ID")}</strong>
            <span>{trend.label}</span>
            <em>{trend.growth}</em>
          </div>
        </div>
        <FilterDropdown
          id="tren-bulan"
          variant="plain"
          align="right"
          value={month}
          onChange={setMonth}
          options={DROPDOWN_OPTIONS["tren-bulan"]}
          formatLabel={(v) => v}
          ariaLabel="Pilih bulan grafik"
        />
      </div>
      {/* Bungkus flex ini perlu supaya grafik ikut tinggi kartu, bukan tinggi bawaannya
          sendiri (lihat pola yang sama di ReportTrendChart.tsx untuk Laporan).
          Kartu ini sendiri sudah dipaksa tinggi tetap lewat globals.css (.analytics-panel). */}
      <div className="position-relative w-100 d-flex u-flex-1" style={{ minHeight: 0 }}>
        <LineChart
          main={trend.main}
          comp={trend.comp}
          max={trend.max}
          yTicks={yTicks}
          xLabels={xLabels}
          tipMain={tip(trend.mainLabels, trend.main)}
          tipComp={tip(trend.compLabels, trend.comp)}
          ariaLabel={`Grafik jumlah pesanan harian, ${month.toLowerCase()}`}
        />
      </div>
    </section>
  );
}
