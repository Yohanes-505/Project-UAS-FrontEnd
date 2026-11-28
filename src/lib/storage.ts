/**
 * Key localStorage dan helper token sesi admin. Data menu, pesanan, reservasi,
 * katering, promo, dan pengaturan semuanya di database (lihat backend/server.js);
 * yang disimpan di localStorage browser cuma token login admin.
 *
 * Dulu (item 2 di daftar finishing) login cuma flag `"true"` yang ditaruh sendiri
 * oleh frontend, backend sama sekali tidak mengecek siapa pun -> lihat
 * src/lib/auth.ts dan backend/server.js (requireAuth) untuk alur tokennya sekarang.
 */
export const STORAGE_KEYS = {
  auth: "lamak-bana-admin-auth",
} as const;

/** Event di window: token baru saja dihapus (logout / sesi habis) -> tab ini harus balik ke login. */
export const SESSION_EXPIRED_EVENT = "lamak-bana-session-expired";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(STORAGE_KEYS.auth);
  } catch {
    return null;
  }
}

export function setToken(token: string) {
  try {
    window.localStorage.setItem(STORAGE_KEYS.auth, token);
  } catch {
    /* mis. private browsing yang memblokir localStorage; abaikan */
  }
}

export function clearToken() {
  try {
    window.localStorage.removeItem(STORAGE_KEYS.auth);
  } catch {
    /* abaikan */
  }
  if (typeof window !== "undefined") window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
}
