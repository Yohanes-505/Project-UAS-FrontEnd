"use client";

import { useEffect, useState } from "react";
import { AdminPage, PageHeading } from "@/components/admin/AdminPage";
import { PromoEditor } from "@/components/admin/promo/PromoEditor";
import { PromoRow } from "@/components/admin/promo/PromoRow";
import { Button } from "@/components/ui/Button";
import { Icon, type IconName } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { useApiList } from "@/hooks/useApiList";
import { errorMessage } from "@/lib/api";
import { cx, isoShift, todayISO } from "@/lib/format";
import { PROMO_FILTERS, PROMO_STATUS_LABEL, promoStatus, type PromoStatus } from "@/lib/promo"; // UBAH
import type { Promo } from "@/types";

const SUMMARY: Array<{ status: PromoStatus; label: string; icon: IconName; tone: string; delay: number }> = [
  { status: "Aktif", label: "Sedang Berlangsung", icon: "badge-percent", tone: "is-active", delay: 80 }, // UBAH
  { status: "Terjadwal", label: "Terjadwal", icon: "calendar-clock", tone: "is-scheduled", delay: 110 },
  { status: "Nonaktif", label: "Tidak Aktif", icon: "eye-off", tone: "is-off", delay: 140 },
];

export default function PromoPage() {
  const showToast = useToast();
  // Data promo dari backend (PostgreSQL). Tanpa fallback: kalau backend mati, error langsung terlihat.
  const { items: promos, error, create, update, patch, remove } = useApiList<Promo>("/api/promo");
  const [filter, setFilter] = useState<"Semua" | PromoStatus>("Semua");
  const [editing, setEditing] = useState<Promo | null>(null);

  // Tanggal hari ini baru diketahui di browser; sebelum itu daftar belum ditampilkan
  // supaya hasil render server dan browser selalu sama.
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => setToday(todayISO()), []);

  // Kalau backend tidak bisa dihubungi, beri tahu admin (daftar promo akan kosong).
  useEffect(() => { if (error) showToast(error); }, [error]); // eslint-disable-line react-hooks/exhaustive-deps

  const openNew = () => {
    const start = today ?? todayISO();
    setEditing({
      id: "",
      name: "",
      type: "Diskon Persen",
      value: "",
      start,
      end: isoShift(start, 7),
      active: true,
      website: true,
      desc: "",
    });
  };

  const handleSave = async (promo: Promo) => {
    const isNew = !promo.id;
    try {
      if (isNew) await create(promo); else await update(promo.id, promo);
      showToast(isNew ? "Promo baru berhasil ditambahkan." : "Promo berhasil diperbarui.");
      setEditing(null);
    } catch (err) {
      showToast(errorMessage(err, "Promo gagal disimpan."));
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await remove(id);
      showToast("Promo dihapus.");
      setEditing(null);
    } catch (err) {
      showToast(errorMessage(err, "Promo gagal dihapus."));
    }
  };

  const toggleWebsite = async (id: string) => {
    const target = promos.find((p) => p.id === id);
    if (!target) return;
    try {
      await patch(id, { website: !target.website });
      showToast(target.website ? "Promo disembunyikan dari website." : "Promo ditampilkan di website.");
    } catch (err) {
      showToast(errorMessage(err, "Perubahan gagal disimpan."));
    }
  };

  const rows = today
    ? promos.map((promo) => ({ promo, status: promoStatus(promo, today) }))
    : [];
  const visible = rows.filter((row) => filter === "Semua" || row.status === filter);
  const count = (status: PromoStatus) => rows.filter((row) => row.status === status).length;

  return (
    <AdminPage id="page-promo" className="promo-page">
      <PageHeading
        title="Promo Website"
        subtitle="Kelola promo yang ditampilkan pada landing page Lamak Bana."
        actions={
          <Button id="btn-add-promo" variant="pill" icon="plus" onClick={openNew}>
            Tambah Promo
          </Button>
        }
      />

      <div className="promo-summary-grid">
        {SUMMARY.map((item) => (
          <article
            key={item.status}
            className="reveal promo-summary-card"
            style={{ animationDelay: `${item.delay}ms` }}
          >
            <span className={cx("promo-summary-icon", item.tone)}>
              <Icon name={item.icon} />
            </span>
            <div>
              <p className="promo-summary-label">{item.label}</p>
              <p className="promo-summary-value">{count(item.status)}</p>
            </div>
          </article>
        ))}
      </div>

      <section className="reveal promo-list-card" style={{ animationDelay: "180ms" }}>
        <div className="promo-list-head">
          <div>
            <p className="u-text-base fw-semibold u-text-ink">Daftar Promo</p>
            <p className="u-text-xs ink60">
              Promo aktif dapat ditampilkan pada section “Promo Spesial Minggu Ini”.
            </p>
          </div>
          <div id="promo-tabs" className="promo-tabs">
            {PROMO_FILTERS.map((status) => (
              <button
                key={status}
                type="button"
                className={cx("promo-tab", filter === status && "is-active")}
                onClick={() => setFilter(status)}
              >
                {status === "Semua" ? status : PROMO_STATUS_LABEL[status]} {/* UBAH */}
              </button>
            ))}
          </div>
        </div>

        <div id="promo-list" className="promo-list">
          {today && visible.length === 0 && (
            <div className="promo-empty">Belum ada promo pada kategori ini.</div>
          )}
          {visible.map(({ promo, status }) => (
            <PromoRow
              key={promo.id}
              promo={promo}
              status={status}
              onEdit={() => setEditing(promo)}
              onToggleWebsite={() => toggleWebsite(promo.id)}
            />
          ))}
        </div>
      </section>

      {editing && (
        <PromoEditor
          key={editing.id || "baru"}
          initial={editing}
          onClose={() => setEditing(null)}
          onSave={handleSave}
          onDelete={handleDelete}
        />
      )}
    </AdminPage>
  );
}