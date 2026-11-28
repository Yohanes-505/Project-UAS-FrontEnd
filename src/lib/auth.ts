import { apiGet, apiSend } from "./api";
import { clearToken, getToken, setToken, SESSION_EXPIRED_EVENT } from "./storage";

/*
 * Gerbang akses admin. Login sekarang diverifikasi oleh BACKEND (lihat
 * backend/server.js, POST /api/auth/login), bukan sekadar flag localStorage
 * yang ditaruh sendiri oleh frontend seperti sebelumnya. Backend menyimpan
 * username/password (lewat env ADMIN_USERNAME/ADMIN_PASSWORD) dan mengeluarkan
 * token acak; token itu disimpan di sini dan dikirim otomatis di header
 * Authorization pada setiap panggilan API admin (lihat src/lib/api.ts).
 *
 * Catatan jujur untuk laporan "batasan sistem": token disimpan di MEMORI
 * server (bukan database), jadi kalau backend-nya di-restart semua admin
 * otomatis logout dan harus login ulang. Untuk tugas skala ini itu cukup;
 * untuk server sungguhan biasanya token/session disimpan di database atau
 * Redis supaya bertahan lewat restart.
 */
export const LOGIN_PATH = "/security-check";
export const ADMIN_PATH = "/admin-dashboard";

export { SESSION_EXPIRED_EVENT };

/** Cek cepat di browser saja (ada token tersimpan atau tidak). Ini tidak menjamin
 *  tokennya masih berlaku di backend -> AuthGuard memverifikasi ulang lewat
 *  GET /api/auth/me setiap halaman admin dibuka. */
export function isAuthenticated(): boolean {
  return !!getToken();
}

/** Login ke backend. Melempar ApiError (pesannya sudah siap ditampilkan) kalau ditolak. */
export async function login(username: string, password: string): Promise<void> {
  const { token } = await apiSend<{ token: string }>("POST", "/api/auth/login", { username, password });
  setToken(token);
}

/** Tokennya masih berlaku di backend? Dipakai AuthGuard saat dashboard dibuka. */
export async function verifySession(): Promise<boolean> {
  try {
    await apiGet("/api/auth/me");
    return true;
  } catch {
    return false;
  }
}

export async function logout(): Promise<void> {
  try {
    await apiSend("POST", "/api/auth/logout");
  } catch {
    /* token mungkin sudah tidak berlaku di backend (mis. sudah kedaluwarsa) - tetap
       hapus tokennya di browser, logout tetap harus berhasil dari sisi pengguna. */
  }
  clearToken();
}
