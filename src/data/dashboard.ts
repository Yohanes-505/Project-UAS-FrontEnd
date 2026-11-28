// Tipe untuk panel Dashboard. Isinya dihitung dari backend di src/lib/dashboard.ts.
export interface AgendaItem {
  time: string;
  name: string;
  detail: string;
  href: string;
}
