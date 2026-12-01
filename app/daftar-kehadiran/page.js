import DashboardView from "@/components/DashboardView";

export const metadata = {
  title: "Daftar Kehadiran — DKM Paramadina",
  description:
    "Pantau peserta terdaftar, scan QR tiket kehadiran, dan ekspor laporan.",
};

export default function DaftarKehadiranPage() {
  return <DashboardView initialSection="attendance" />;
}
