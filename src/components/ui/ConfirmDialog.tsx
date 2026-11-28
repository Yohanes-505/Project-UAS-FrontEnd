"use client";

import { Icon, type IconName } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";

interface ConfirmDialogProps {
  open: boolean;
  icon?: IconName;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Dialog konfirmasi dua langkah untuk aksi yang tidak bisa dibatalkan
 * (mis. "Batalkan pesanan"). Klik tombol aksli (langkah 1) membuka dialog ini;
 * klik "Ya" di dalamnya (langkah 2) baru benar-benar menjalankan aksinya.
 *
 * Memakai ulang gaya ".logout-confirm-*" di globals.css (dialog konfirmasi
 * logout) supaya tidak perlu CSS baru — bentuknya memang sama: ikon bulat,
 * judul, deskripsi, dua tombol.
 *
 *   const [confirmOpen, setConfirmOpen] = useState(false);
 *   <ConfirmDialog
 *     open={confirmOpen}
 *     title="Batalkan pesanan ini?"
 *     description="Status akan berubah menjadi Dibatalkan dan tidak bisa diproses lagi."
 *     confirmLabel="Ya, batalkan"
 *     onCancel={() => setConfirmOpen(false)}
 *     onConfirm={() => { setConfirmOpen(false); doCancel(); }}
 *   />
 */
export function ConfirmDialog({
  open,
  icon = "triangle-alert",
  title,
  description,
  confirmLabel = "Ya, lanjutkan",
  cancelLabel = "Batal",
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <Modal open={open} onClose={onCancel} labelledBy="confirm-dialog-title" describedBy="confirm-dialog-desc">
      <div className="logout-confirm-box">
        <span className="logout-confirm-icon">
          <Icon name={icon} />
        </span>
        <p id="confirm-dialog-title" className="logout-confirm-title">
          {title}
        </p>
        <p id="confirm-dialog-desc" className="logout-confirm-desc">
          {description}
        </p>
        <div className="logout-confirm-actions">
          <button type="button" className="logout-cancel" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button type="button" className="logout-submit" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
