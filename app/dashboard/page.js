import DashboardView from "@/components/DashboardView";

export const metadata = {
  title: "Dashboard Event — DKM Paramadina",
  description:
    "Kelola acara, gambar formulir pendaftaran, kuota peserta, dan daftar kehadiran.",
};

export default function DashboardPage() {
  return <DashboardView initialSection="dashboard" />;
}
