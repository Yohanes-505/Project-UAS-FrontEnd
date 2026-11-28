import { formatBookingDate } from "@/lib/booking";
import { cateringPayment, cateringRupiah } from "@/lib/catering";
import type { Catering, Settings } from "@/types";

/**
 * Struk katering untuk dicetak (tombol "Cetak Struk" di CateringDetail).
 * Komponen ini sendiri tidak pernah terlihat di layar: ".catering-receipt-print"
 * disembunyikan lewat globals.css dan hanya dimunculkan oleh aturan
 * `@media print` saat <body> diberi class "is-printing-catering"
 * (lihat CateringDetail.tsx, fungsi handlePrint).
 */
export function CateringReceipt({ catering: c, settings }: { catering: Catering; settings: Settings }) {
  const { balance } = cateringPayment(c);
  return (
    <div id="catering-receipt-print" className="catering-receipt-print">
      <div className="catering-receipt-head">
        <p className="catering-receipt-store">{settings.storeName || "Lamak Bana"}</p>
        {settings.storeAddress && <p>{settings.storeAddress}</p>}
        <p>
          {[settings.storeCity, settings.storePhone].filter(Boolean).join(" · ")}
        </p>
      </div>

      <div className="catering-receipt-divider" />

      <div className="catering-receipt-row">
        <span>No. Pesanan</span>
        <strong>{c.id}</strong>
      </div>
      <div className="catering-receipt-row">
        <span>Dicetak</span>
        <strong>{formatBookingDate(new Date().toISOString().slice(0, 10))}</strong>
      </div>

      <div className="catering-receipt-divider" />

      <div className="catering-receipt-row">
        <span>Pelanggan</span>
        <strong>{c.customer}</strong>
      </div>
      <div className="catering-receipt-row">
        <span>PIC</span>
        <strong>{c.pic} · {c.phone}</strong>
      </div>
      <div className="catering-receipt-row">
        <span>Acara</span>
        <strong>{c.event}</strong>
      </div>
      <div className="catering-receipt-row">
        <span>Jadwal</span>
        <strong>{formatBookingDate(c.date)} · {c.time}</strong>
      </div>
      <div className="catering-receipt-row">
        <span>Jumlah</span>
        <strong>{c.pax} pax</strong>
      </div>
      <div className="catering-receipt-row">
        <span>Layanan</span>
        <strong>{c.service}</strong>
      </div>
      {c.address && (
        <div className="catering-receipt-row">
          <span>Lokasi</span>
          <strong>{c.address}</strong>
        </div>
      )}

      <div className="catering-receipt-divider" />

      <div className="catering-receipt-package">{c.package || "—"}</div>

      <div className="catering-receipt-divider" />

      <div className="catering-receipt-row catering-receipt-total">
        <span>Total</span>
        <strong>{cateringRupiah(c.total)}</strong>
      </div>
      <div className="catering-receipt-row">
        <span>DP Dibayar</span>
        <strong>{cateringRupiah(c.dp)}</strong>
      </div>
      <div className="catering-receipt-row">
        <span>Sisa Bayar</span>
        <strong>{balance ? cateringRupiah(balance) : "LUNAS"}</strong>
      </div>

      <div className="catering-receipt-divider" />

      <div className="catering-receipt-row">
        <span>Status</span>
        <strong>{c.status}</strong>
      </div>
      {c.note && (
        <div className="catering-receipt-note">
          <span>Catatan:</span> {c.note}
        </div>
      )}

      <p className="catering-receipt-foot">Terima kasih telah memesan di {settings.storeName || "Lamak Bana"}.</p>
    </div>
  );
}
