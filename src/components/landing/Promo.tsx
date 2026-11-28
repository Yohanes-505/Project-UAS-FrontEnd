"use client";

import { useEffect, useState, type ReactNode } from "react";
import { PROMO_DATA_DEFAULT } from "@/data/promo";
import { useApiList } from "@/hooks/useApiList";
import { cx, photoUrl, todayISO } from "@/lib/format";
import { isPromoLive } from "@/lib/promo";
import type { Promo as PromoType } from "@/types";
import { useLanding } from "./context";

type Slot = {
  card: string;
  text: string;
  badge: string;
  badgeExtra: string;
  circle: string;
  button: string;
};

// Tiga slot desain: kuning & merah di kolom kiri, hijau di kolom kanan.
const SLOTS: Slot[] = [
  { card: "card-yellow", text: "text-black", badge: "badge-red", badgeExtra: "", circle: "circle-small", button: "btn-solid-red" },
  { card: "card-red", text: "text-light", badge: "badge-white", badgeExtra: "", circle: "circle-small", button: "btn-cream" },
  { card: "card-green", text: "text-light", badge: "badge-white", badgeExtra: "badge-top-right", circle: "circle-large", button: "btn-cream" },
];

// Dipakai kalau ada 4 promo: semua kartu mendatar (2 kiri, 2 kanan).
// Hijau memakai kelas card-green-row, karena card-green didesain tinggi untuk layout 3 promo.
const SLOTS_2X2: Slot[] = [
  SLOTS[0], // kuning
  SLOTS[1], // merah
  { card: "card-green-row", text: "text-light", badge: "badge-white", badgeExtra: "", circle: "circle-small", button: "btn-cream" },
  SLOTS[0], // kuning
];

function PromoCard({ promo, slot }: { promo: PromoType; slot: Slot }) {
  const { openOrder } = useLanding();
  const photo = photoUrl(promo.image);
  return (
    <article className={cx("promo-card", slot.card, "reveal")}>
      <div className={cx("card-badge", slot.badge, slot.badgeExtra)} aria-label={`Nilai promo ${promo.value}`}>
        {promo.value}
      </div>
      <div className={cx("card-content", slot.text)}>
        <h3 className="card-title">{promo.name}</h3>
        <p className="card-desc">{promo.desc}</p>
        <button type="button" className={slot.button} onClick={() => openOrder({ promoId: promo.id })}>
          Pakai Promo
        </button>
      </div>
      <div className={cx("card-circle", slot.circle, photo && "has-photo")} aria-hidden="true">
        {photo ? <img className="card-circle-img" src={photo} alt="" loading="lazy" /> : <span>Foto promo</span>}
      </div>
    </article>
  );
}

export function Promo() {
  const { items: all } = useApiList("/api/promo", PROMO_DATA_DEFAULT);
  // Tanggal dibaca di browser (bukan saat render server) supaya tidak beda dengan hasil hidrasi.
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => setToday(todayISO()), []);
  const list = today ? all.filter((p) => isPromoLive(p, today)).slice(0, 4) : [];
  const grid2x2 = list.length === 4;
  const slots = grid2x2 ? SLOTS_2X2 : SLOTS;
  const left = list.length > 2 ? list.slice(0, 2) : list;
  const right = list.length > 2 ? list.slice(2) : [];

  let body: ReactNode = today ? (
    <p className="kategori-empty text-light">Belum ada promo aktif. Nantikan penawaran berikutnya.</p>
  ) : null;
  if (list.length > 0) {
    body = (
      <div
  className={cx("promo-grid", grid2x2 && "promo-grid-2x2")}
  style={right.length ? undefined : { gridTemplateColumns: "1fr" }}
>
        <div className="promo-col-left">
          {left.map((p, i) => (
            <PromoCard key={p.id} promo={p} slot={slots[i]} />
          ))}
        </div>
        {right.length > 0 && (
          <div className={grid2x2 ? "promo-col-left" : "promo-col-right"}>
            {right.map((p, i) => (
              <PromoCard key={p.id} promo={p} slot={slots[i + 2]} />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <section className="promo-section" id="promo" style={{ scrollMarginTop: "var(--navbar-offset)" }}>
      <div className="promo-header reveal">
        <p className="promo-tag">PROMO</p>
        <h2 className="promo-title text-black">PENAWARAN SPESIAL</h2>
        <p className="promo-subtitle">Hemat lebih banyak untuk hidangan favoritmu.</p>
      </div>
      {body}
    </section>
  );
}