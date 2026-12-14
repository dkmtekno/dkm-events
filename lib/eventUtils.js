export const DEFAULT_EVENT = {
  id: null,
  nama: "Islamic Leadership Upgrade",
  tanggal: "2026-12-20",
  tema: "Penguatan fundamental kepemimpinan Islam di era modern",
  kuota: 100,
  jumlahSesi: 1,
  gambar: "/ilustrasi_bukber.png",
  isActive: true,
  registeredCount: 0,
};

export const PRESET_EVENT_IMAGES = [
  { label: "Ilustrasi Bukber", src: "/ilustrasi_bukber.png" },
  { label: "Ilustrasi Isra Mi'raj", src: "/Ilustrasi_Isra_Miraj.png" },
  { label: "Buka Puasa", src: "/buka_puasa.png" },
  { label: "Logo DKM", src: "/logo_dkm_paramadina.png" },
];

/**
 * Format YYYY-MM-DD (or ISO string) into readable Indonesian date, e.g. "Minggu, 20 Desember 2026".
 * Falls back gracefully to the original string if it is custom text.
 */
export function formatEventDate(dateStr) {
  if (!dateStr) return "-";
  const match = /^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim());
  const parsed = match ? new Date(`${dateStr.trim()}T00:00:00`) : new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) {
    return dateStr;
  }
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(parsed);
}
