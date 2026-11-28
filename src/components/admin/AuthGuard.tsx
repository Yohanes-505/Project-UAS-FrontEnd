"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { isAuthenticated, LOGIN_PATH, SESSION_EXPIRED_EVENT, verifySession } from "@/lib/auth";
import { STORAGE_KEYS } from "@/lib/storage";

/**
 * Pelindung halaman admin. Kalau belum login, langsung dialihkan ke
 * /security-check dan isi dashboard tidak sempat tampil.
 */
export function AuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace(LOGIN_PATH);
      return;
    }
    setAllowed(true);

    // Ada token di browser, tapi belum tentu masih berlaku di backend: bisa kedaluwarsa,
    // atau backend baru saja di-restart (token disimpan di memori server, lihat
    // backend/server.js). Cek sekali ke backend saat dashboard dibuka, supaya kalau
    // sudah tidak valid, langsung diarahkan ke login - bukan gagal diam-diam satu-satu
    // setiap kali halaman memanggil API.
    let alive = true;
    verifySession().then((ok) => {
      if (alive && !ok) router.replace(LOGIN_PATH);
    });

    // Logout di tab lain -> tab ini ikut keluar.
    const onStorage = (event: StorageEvent) => {
      if ((event.key === STORAGE_KEYS.auth || event.key === null) && !isAuthenticated()) {
        router.replace(LOGIN_PATH);
      }
    };
    // Token dihapus di tab INI sendiri (logout, atau salah satu panggilan API baru
    // saja dapat 401 dan src/lib/api.ts menghapus tokennya) - event "storage" bawaan
    // browser tidak pernah terpicu untuk tab yang sama, jadi perlu event sendiri.
    const onSessionExpired = () => router.replace(LOGIN_PATH);
    // Tombol Back setelah logout (halaman dari cache browser).
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted && !isAuthenticated()) window.location.replace(LOGIN_PATH);
    };

    window.addEventListener("storage", onStorage);
    window.addEventListener(SESSION_EXPIRED_EVENT, onSessionExpired);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      alive = false;
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(SESSION_EXPIRED_EVENT, onSessionExpired);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [router]);

  if (!allowed) return null;
  return <>{children}</>;
}
