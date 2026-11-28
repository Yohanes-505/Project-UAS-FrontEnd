import { cx } from "@/lib/format";
import type { FinanceSummary } from "@/lib/dashboard";

/** Panel ringkasan pendapatan bulan ini, pembanding bulan lalu, kanal, dan performa. */
export function FinancePanel({ summary: f }: { summary: FinanceSummary }) {
  return (
    <section className="finance-panel work-surface reveal" style={{ animationDelay: "150ms" }}>
      <div className="finance-summary">
        <span>Pendapatan bulan ini</span>
        <strong>{f.revenue}</strong>
        <small>{f.targetLabel}</small>
      </div>
      <div className="target-track" aria-label={`${f.targetPercent} persen dari pendapatan bulan lalu`}>
        <span style={{ width: `${f.targetPercent}%` }} />
      </div>
      <div className="channel-list">
        {f.channels.map((channel) => (
          <div key={channel.name} className="channel-row">
            <span>{channel.name}</span>
            <strong>{channel.amount}</strong>
            <small>{channel.share}</small>
          </div>
        ))}
        {f.channels.length === 0 && <p className="u-text-xs ink60">Belum ada pesanan bulan ini.</p>}
      </div>
      <div className="performance-list">
        {f.performance.map((item) => (
          <div key={item.label} className={cx(item.danger && "is-danger")}>
            <span>{item.label}</span>
            <strong>{item.value}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}
