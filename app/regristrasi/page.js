"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toast, Toaster } from "react-hot-toast";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import withReactContent from "sweetalert2-react-content";
import Fireflies from "../../components/Fireflies";
import {
  UserIcon,
  EnvelopeIcon,
  AcademicCapIcon,
  IdentificationIcon,
  UserGroupIcon,
  BriefcaseIcon,
  CalendarIcon,
  ArrowLeftIcon,
  InformationCircleIcon,
  ChevronDownIcon,
  QrCodeIcon,
  ArrowDownTrayIcon,
  CheckCircleIcon,
  XMarkIcon
} from "@heroicons/react/24/outline";
import { DEFAULT_EVENT, formatEventDate } from "@/lib/eventUtils";

export default function FormPage() {
  const [formData, setFormData] = useState({
    nama: "",
    prodi: "",
    nim: "",
    email: "",
    status: "",
    angkatan: "",
    divisi: "",
    periode: "",
    sesi: "",
  });

  const [activeEvent, setActiveEvent] = useState(DEFAULT_EVENT);
  const [submitted, setSubmitted] = useState(false);
  const [role, setRole] = useState("");
  const [registeredTicket, setRegisteredTicket] = useState(null);
  const MySwal = withReactContent(Swal);
  const router = useRouter();

  useEffect(() => {
    const fetchActiveEvent = async () => {
      try {
        const res = await fetch("/api/events");
        if (!res.ok) return;
        const data = await res.json();
        if (data.activeEvent) {
          setActiveEvent(data.activeEvent);
        }
      } catch (err) {
        console.error("Gagal memuat informasi event:", err);
      }
    };
    fetchActiveEvent();
  }, []);

  useEffect(() => {
    const storedRole = sessionStorage.getItem("role");
    if (storedRole) {
      setRole(storedRole);

      const statusValue = storedRole === "Dosen/Umum" ? "Umum" : storedRole;

      setFormData((prev) => ({
        ...prev,
        status: statusValue,
        nim: statusValue === "Umum" || statusValue === "Alumni DKM" ? "" : prev.nim,
        prodi: statusValue === "Umum" || statusValue === "Alumni DKM" ? "" : prev.prodi,
        angkatan: statusValue === "Mahasiswa" ? prev.angkatan : "",
        divisi: statusValue === "Panitia" ? "" : prev.divisi,
        periode: statusValue === "Pengurus DKM" || statusValue === "Alumni DKM" ? `${new Date().getFullYear()}/${new Date().getFullYear() + 1}` : "",
      }));
    }
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
      ...(name === "status"
        ? {
          nim: value === "Umum" || value === "Alumni DKM" ? "" : prev.nim,
          prodi: value === "Umum" || value === "Alumni DKM" ? "" : prev.prodi,
          angkatan: value === "Mahasiswa" ? prev.angkatan : "",
          divisi: value === "Panitia" ? "" : prev.divisi,
          periode: value === "Pengurus DKM" || value === "Alumni DKM" ? `${new Date().getFullYear()}/${new Date().getFullYear() + 1}` : "",
        }
        : {}),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitted(true);

    try {
      if (formData.nim) {
        const checkRes = await fetch(`/api/checkNIM?nim=${formData.nim}`);
        const checkData = await checkRes.json();

        if (checkData.exists) {
          toast.error("NIM sudah terdaftar! Gunakan NIM lain.");
          setSubmitted(false);
          return;
        }
      }

      const res = await fetch("/api/form", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (res.ok) {
        setRegisteredTicket({
          user: data.user,
          qrCode: data.qrCode,
          email: formData.email,
          emailSent: data.emailSent,
        });

        setFormData({
          nama: "",
          prodi: "",
          nim: "",
          email: "",
          status: "",
          angkatan: "",
          divisi: "",
          periode: "",
          sesi: "",
        });
        setSubmitted(false);
        toast.success("Pendaftaran berhasil! QR Code telah diterbitkan.");
      } else {
        toast.error(data.error || "Terjadi kesalahan.");
        setSubmitted(false);
      }
    } catch (error) {
      toast.error("Gagal mengirim permintaan.");
      setSubmitted(false);
    }
  };

  const handleDownloadQr = () => {
    if (!registeredTicket?.qrCode) return;
    const link = document.createElement("a");
    link.href = registeredTicket.qrCode;
    const cleanName = (registeredTicket.user?.nama || "peserta").replace(/[^a-zA-Z0-9]/g, "_");
    link.download = `Tiket_DKM_${cleanName}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("QR Code tiket berhasil diunduh!");
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.08 }
    }
  };

  const itemVariants = {
    hidden: { y: 15, opacity: 0 },
    visible: { y: 0, opacity: 1, transition: { duration: 0.3 } }
  };

  const isAcademicRole = formData.status === "Mahasiswa" || formData.status === "Panitia" || formData.status === "Pengurus DKM";

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-3 sm:p-6 md:p-8 font-['Outfit'] relative overflow-hidden">
      <Fireflies />
      <Toaster position="top-right" />

      <motion.div
        initial={{ opacity: 0, y: 25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-6xl glass rounded-3xl overflow-hidden flex flex-col md:flex-row shadow-2xl relative z-10"
      >
        {/* Left Side - Visual Panel */}
        <div className="md:w-5/12 bg-gradient-to-br from-neutral-900 via-neutral-950 to-black relative overflow-hidden flex flex-col p-6 sm:p-8 md:p-12 text-white border-b md:border-b-0 md:border-r border-white/5">
          <div className="absolute top-0 right-0 w-64 h-64 bg-brand-primary/10 rounded-full -mr-32 -mt-32 blur-3xl animate-pulse" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-brand-accent/15 rounded-full -ml-32 -mb-32 blur-3xl animate-pulse" />

          <div className="relative z-10">
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.6 }}
            >
              <Image
                src="/logo_dkm_paramadina.png"
                alt="Logo DKM"
                width={130}
                height={65}
                className="brightness-0 invert opacity-90 mb-8 md:mb-10"
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: -15 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
              className="space-y-6"
            >
              <div className="relative aspect-square w-full max-w-[260px] mx-auto bg-white/5 rounded-2xl p-4 backdrop-blur-sm border border-white/10 shadow-inner flex items-center justify-center overflow-hidden">
                <img
                  src={activeEvent.gambar || "/ilustrasi_bukber.png"}
                  alt={activeEvent.nama || "Gambar Event"}
                  className="w-full h-full object-contain rounded-xl transition-transform duration-700 hover:scale-105"
                />
              </div>

              <div className="space-y-2.5 text-center md:text-left">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-amber-300 text-xs font-medium border border-white/10">
                  <CalendarIcon className="w-3.5 h-3.5" />
                  <span>{formatEventDate(activeEvent.tanggal)}</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold tracking-tight">
                  {activeEvent.nama}
                </h3>
                <p className="text-neutral-300 text-sm leading-relaxed font-light">
                  {activeEvent.tema}
                </p>
                <div className="pt-1 text-xs text-emerald-300/90 font-medium">
                  Sisa kuota: {Math.max(0, (Number(activeEvent.kuota) || 100) - (Number(activeEvent.registeredCount) || 0))} dari {activeEvent.kuota} peserta
                </div>
                {Number(activeEvent.jumlahSesi) > 0 && (
                  <div className="text-xs text-sky-300/90 font-medium">
                    Jumlah sesi: {Number(activeEvent.jumlahSesi)} sesi
                  </div>
                )}
              </div>
            </motion.div>
          </div>

          <div className="mt-auto pt-8 relative z-10 text-xs font-medium text-white/40 tracking-widest uppercase flex items-center justify-between">
            <span>© {new Date().getFullYear()} DKM Paramadina</span>
            <span className="hidden md:inline-block w-2 h-2 rounded-full bg-emerald-400/80 animate-ping" />
          </div>
        </div>

        {/* Right Side - Form Panel */}
        <div className="md:w-7/12 p-6 sm:p-8 md:p-10 lg:p-12 bg-white/60 dark:bg-slate-900/60 backdrop-blur-md flex flex-col justify-center">
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="w-full max-w-xl mx-auto"
          >
            {/* Header / Navigation */}
            <motion.div variants={itemVariants} className="mb-6 sm:mb-8">
              <div className="flex items-center justify-between gap-3 mb-3">
                <button
                  type="button"
                  onClick={() => router.push('/')}
                  className="group inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-brand-primary dark:text-slate-400 dark:hover:text-brand-primary transition-all py-1.5 px-3 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700"
                >
                  <ArrowLeftIcon className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
                  <span>Ganti Kategori</span>
                </button>

                {formData.status && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-brand-primary/10 text-brand-primary border border-brand-primary/20 shadow-sm">
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-primary animate-pulse" />
                    {formData.status === "Umum" ? "Dosen / Umum" : formData.status}
                  </span>
                )}
              </div>

              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                {role ? `Formulir ${role}` : "Formulir Pendaftaran"}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                Lengkapi formulir di bawah ini dengan data yang benar untuk bergabung.
              </p>
            </motion.div>

            {/* Main Form */}
            <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
              {/* Row 1: Nama Lengkap (Kiri) & Email (Kanan) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Field: Nama Lengkap */}
                <motion.div variants={itemVariants} className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Nama Lengkap <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-brand-primary transition-colors">
                      <UserIcon className="h-5 w-5" />
                    </div>
                    <input
                      type="text"
                      name="nama"
                      autoComplete="name"
                      placeholder="Nama Lengkap Anda"
                      value={formData.nama}
                      onChange={handleChange}
                      className="w-full pl-11 pr-4 py-3 rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 focus:border-brand-primary dark:focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10 transition-all outline-none text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm shadow-sm"
                      required
                    />
                  </div>
                </motion.div>

                {/* Field: Alamat Email */}
                <motion.div variants={itemVariants} className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Alamat Email <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-brand-primary transition-colors">
                      <EnvelopeIcon className="h-5 w-5" />
                    </div>
                    <input
                      type="email"
                      name="email"
                      autoComplete="email"
                      placeholder="nama@email.com"
                      value={formData.email}
                      onChange={handleChange}
                      className="w-full pl-11 pr-4 py-3 rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 focus:border-brand-primary dark:focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10 transition-all outline-none text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm shadow-sm"
                      required
                    />
                  </div>
                </motion.div>
              </div>

              {/* Row 2: Status Kepesertaan (Kiri) & Program Studi / Periode / Info (Kanan) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Field: Status Kepesertaan */}
                <motion.div variants={itemVariants} className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Status Kepesertaan <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-brand-primary transition-colors">
                      <UserGroupIcon className="h-5 w-5" />
                    </div>
                    <select
                      name="status"
                      value={formData.status}
                      onChange={handleChange}
                      className="w-full pl-11 pr-10 py-3 rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 focus:border-brand-primary dark:focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10 transition-all outline-none appearance-none text-slate-900 dark:text-white text-sm shadow-sm cursor-pointer"
                      required
                    >
                      <option value="">Pilih Status</option>
                      <option value="Mahasiswa">Mahasiswa</option>
                      <option value="Umum">Dosen / Umum</option>
                      <option value="Panitia">Panitia</option>
                      <option value="Pengurus DKM">Pengurus DKM</option>
                      <option value="Alumni DKM">Alumni DKM</option>
                    </select>
                    <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-slate-400 group-hover:text-slate-600 transition-colors">
                      <ChevronDownIcon className="h-4 w-4" />
                    </div>
                  </div>
                </motion.div>

                {/* Kanan Row 2: Program Studi OR Periode OR Info Box */}
                {isAcademicRole ? (
                  <motion.div
                    key="prodi-field"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-1.5"
                  >
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                      Program Studi <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-brand-primary transition-colors">
                        <AcademicCapIcon className="h-5 w-5" />
                      </div>
                      <select
                        name="prodi"
                        value={formData.prodi}
                        onChange={handleChange}
                        className="w-full pl-11 pr-10 py-3 rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 focus:border-brand-primary dark:focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10 transition-all outline-none appearance-none text-slate-900 dark:text-white text-sm shadow-sm cursor-pointer"
                        required
                      >
                        <option value="">Pilih Program Studi</option>
                        <option value="Manajemen dan Bisnis">Manajemen dan Bisnis</option>
                        <option value="Desain Komunikasi Visual">Desain Komunikasi Visual</option>
                        <option value="Teknik Informatika">Teknik Informatika</option>
                        <option value="Desain Produk">Desain Produk</option>
                        <option value="Falsafah dan Agama">Falsafah dan Agama</option>
                        <option value="Hubungan Internasional">Hubungan Internasional</option>
                        <option value="Ilmu Komunikasi">Ilmu Komunikasi</option>
                        <option value="Psikologi">Psikologi</option>
                      </select>
                      <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-slate-400 group-hover:text-slate-600 transition-colors">
                        <ChevronDownIcon className="h-4 w-4" />
                      </div>
                    </div>
                  </motion.div>
                ) : formData.status === "Alumni DKM" ? (
                  <motion.div
                    key="alumni-periode"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-1.5"
                  >
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                      Periode Pengurusan <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-brand-primary transition-colors">
                        <CalendarIcon className="h-5 w-5" />
                      </div>
                      <input
                        type="text"
                        name="periode"
                        placeholder="Contoh: 2022/2023"
                        value={formData.periode}
                        onChange={handleChange}
                        className="w-full pl-11 pr-4 py-3 rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 focus:border-brand-primary dark:focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10 transition-all outline-none text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm shadow-sm"
                        required
                      />
                    </div>
                  </motion.div>
                ) : formData.status === "Umum" ? (
                  <motion.div
                    key="umum-info"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25 }}
                    className="flex items-center gap-3 p-3 rounded-xl bg-slate-100/70 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/60 text-slate-600 dark:text-slate-300 text-xs self-end h-[48px]"
                  >
                    <InformationCircleIcon className="w-5 h-5 text-brand-primary shrink-0" />
                    <span className="leading-tight">Kategori Umum tidak memerlukan pengisian NIM & Prodi.</span>
                  </motion.div>
                ) : (
                  <div className="hidden sm:flex items-center gap-2 p-3 rounded-xl bg-slate-50/50 dark:bg-slate-800/20 border border-dashed border-slate-200 dark:border-slate-800 text-slate-400 text-xs self-end h-[48px]">
                    <InformationCircleIcon className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>Pilih status untuk opsi data lanjutan</span>
                  </div>
                )}
              </div>

              {/* Row: Pilih Sesi Event */}
              {Number(activeEvent.jumlahSesi) > 0 && (
                <motion.div variants={itemVariants} className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Sesi Event <span className="text-slate-400 normal-case font-normal">(Opsional)</span>
                  </label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-brand-primary transition-colors">
                      <CalendarIcon className="h-5 w-5" />
                    </div>
                    <select
                      name="sesi"
                      value={formData.sesi}
                      onChange={handleChange}
                      className="w-full pl-11 pr-10 py-3 rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 focus:border-brand-primary dark:focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10 transition-all outline-none appearance-none text-slate-900 dark:text-white text-sm shadow-sm cursor-pointer"
                    >
                      <option value="">Tidak memilih sesi</option>
                      {Array.from(
                        { length: Number(activeEvent.jumlahSesi) },
                        (_, i) => i + 1
                      ).map((n) => (
                        <option key={n} value={n}>
                          Sesi {n}
                        </option>
                      ))}
                    </select>
                    <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-slate-400 group-hover:text-slate-600 transition-colors">
                      <ChevronDownIcon className="h-4 w-4" />
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">
                    Opsional — pilih sesi kehadiran jika event ini memiliki sesi.
                  </p>
                </motion.div>
              )}

              {/* Row 3: Conditional fields (Kiri & Kanan Berdampingan) */}
              <AnimatePresence mode="wait">
                {formData.status === "Mahasiswa" && (
                  <motion.div
                    key="mahasiswa-pair"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.25 }}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-4 overflow-hidden pt-1"
                  >
                    {/* NIM (Kiri) */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        NIM (Nomor Induk) <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-brand-primary transition-colors">
                          <IdentificationIcon className="h-5 w-5" />
                        </div>
                        <input
                          type="text"
                          inputMode="numeric"
                          name="nim"
                          placeholder="Contoh: 121101234"
                          value={formData.nim}
                          onChange={handleChange}
                          className="w-full pl-11 pr-4 py-3 rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 focus:border-brand-primary dark:focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10 transition-all outline-none text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm shadow-sm"
                          required
                        />
                      </div>
                    </div>

                    {/* Angkatan (Kanan) */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        Tahun Angkatan <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-brand-primary transition-colors">
                          <CalendarIcon className="h-5 w-5" />
                        </div>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={4}
                          name="angkatan"
                          placeholder="Contoh: 2023"
                          value={formData.angkatan}
                          onChange={handleChange}
                          className="w-full pl-11 pr-4 py-3 rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 focus:border-brand-primary dark:focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10 transition-all outline-none text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm shadow-sm"
                          required
                        />
                      </div>
                    </div>
                  </motion.div>
                )}

                {formData.status === "Panitia" && (
                  <motion.div
                    key="panitia-pair"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.25 }}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-4 overflow-hidden pt-1"
                  >
                    {/* NIM (Kiri) */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        NIM / ID Panitia <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-brand-primary transition-colors">
                          <IdentificationIcon className="h-5 w-5" />
                        </div>
                        <input
                          type="text"
                          name="nim"
                          placeholder="Contoh: 121101234"
                          value={formData.nim}
                          onChange={handleChange}
                          className="w-full pl-11 pr-4 py-3 rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 focus:border-brand-primary dark:focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10 transition-all outline-none text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm shadow-sm"
                          required
                        />
                      </div>
                    </div>

                    {/* Divisi (Kanan) */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        Divisi Kepanitiaan <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-brand-primary transition-colors">
                          <BriefcaseIcon className="h-5 w-5" />
                        </div>
                        <input
                          type="text"
                          name="divisi"
                          placeholder="Contoh: Acara / Logistik"
                          value={formData.divisi}
                          onChange={handleChange}
                          className="w-full pl-11 pr-4 py-3 rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 focus:border-brand-primary dark:focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10 transition-all outline-none text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm shadow-sm"
                          required
                        />
                      </div>
                    </div>
                  </motion.div>
                )}

                {formData.status === "Pengurus DKM" && (
                  <motion.div
                    key="pengurus-pair"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.25 }}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-4 overflow-hidden pt-1"
                  >
                    {/* NIM (Kiri) */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        NIM / ID Pengurus <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-brand-primary transition-colors">
                          <IdentificationIcon className="h-5 w-5" />
                        </div>
                        <input
                          type="text"
                          name="nim"
                          placeholder="Contoh: 121101234"
                          value={formData.nim}
                          onChange={handleChange}
                          className="w-full pl-11 pr-4 py-3 rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 focus:border-brand-primary dark:focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10 transition-all outline-none text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm shadow-sm"
                          required
                        />
                      </div>
                    </div>

                    {/* Periode (Kanan) */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        Periode Kepengurusan <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-brand-primary transition-colors">
                          <CalendarIcon className="h-5 w-5" />
                        </div>
                        <input
                          type="text"
                          name="periode"
                          placeholder="Contoh: 2024/2025"
                          value={formData.periode}
                          onChange={handleChange}
                          className="w-full pl-11 pr-4 py-3 rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 focus:border-brand-primary dark:focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10 transition-all outline-none text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm shadow-sm"
                          required
                        />
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Submit Button */}
              <motion.div variants={itemVariants} className="pt-2">
                <motion.button
                  whileHover={{ scale: 1.01, translateY: -2 }}
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={submitted}
                  className="w-full btn-vibrant disabled:bg-slate-400 text-white font-semibold py-3.5 px-6 rounded-xl shadow-lg transition-all flex items-center justify-center space-x-2 text-base cursor-pointer"
                >
                  {submitted ? (
                    <>
                      <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span>Memproses Pendaftaran...</span>
                    </>
                  ) : (
                    <span>Daftar Sekarang</span>
                  )}
                </motion.button>
              </motion.div>
            </form>
          </motion.div>
        </div>
      </motion.div>

      {/* Modal Tiket Berhasil & QR Code */}
      <AnimatePresence>
        {registeredTicket && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 20, opacity: 0 }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl relative text-slate-900 dark:text-white my-8"
            >
              <button
                onClick={() => setRegisteredTicket(null)}
                className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                title="Tutup"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>

              <div className="text-center space-y-4">
                <div className="w-14 h-14 bg-emerald-500/10 text-emerald-500 rounded-2xl flex items-center justify-center mx-auto ring-8 ring-emerald-500/5">
                  <CheckCircleIcon className="w-8 h-8" />
                </div>

                <div>
                  <h3 className="text-2xl font-bold tracking-tight">Pendaftaran Berhasil! 🎉</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    Simpan QR Code berikut untuk presensi kehadiran saat acara.
                  </p>
                </div>

                {/* QR Code Container */}
                <div className="p-4 bg-slate-50 dark:bg-slate-800/80 rounded-2xl border border-slate-200/80 dark:border-slate-700/60 inline-block shadow-inner">
                  {registeredTicket.qrCode ? (
                    <img
                      src={registeredTicket.qrCode}
                      alt="QR Code Kehadiran"
                      className="w-52 h-52 mx-auto rounded-xl shadow-md bg-white p-2"
                    />
                  ) : (
                    <div className="w-52 h-52 flex items-center justify-center text-slate-400">
                      QR Code tidak tersedia
                    </div>
                  )}
                  <p className="text-[11px] font-mono text-slate-400 mt-2 truncate max-w-[210px] mx-auto">
                    ID: {registeredTicket.user?.id}
                  </p>
                </div>

                {/* Participant Info */}
                <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-3.5 text-left text-xs space-y-1.5 border border-slate-100 dark:border-slate-800">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400">Event:</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200 text-right">{activeEvent.nama}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Nama:</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{registeredTicket.user?.nama}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Kategori:</span>
                    <span className="font-semibold text-brand-primary">{registeredTicket.user?.status}</span>
                  </div>
                  {registeredTicket.user?.sesi && (
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Sesi:</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        Sesi {registeredTicket.user?.sesi}
                      </span>
                    </div>
                  )}
                  {registeredTicket.user?.nim && (
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">NIM:</span>
                      <span className="font-mono text-slate-700 dark:text-slate-300">{registeredTicket.user?.nim}</span>
                    </div>
                  )}
                  {registeredTicket.user?.prodi && registeredTicket.user?.prodi !== "-" && (
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Prodi:</span>
                      <span className="text-slate-700 dark:text-slate-300">{registeredTicket.user?.prodi}</span>
                    </div>
                  )}
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  📧 QR Code ini juga otomatis dikirimkan ke email <strong className="text-slate-700 dark:text-slate-200">{registeredTicket.email}</strong>.
                </p>

                {/* Actions */}
                <div className="pt-2 flex flex-col sm:flex-row gap-3">
                  <button
                    onClick={handleDownloadQr}
                    className="flex-1 py-3 px-4 rounded-xl bg-brand-primary hover:bg-blue-600 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-brand-primary/25 transition-all cursor-pointer"
                  >
                    <ArrowDownTrayIcon className="w-4 h-4" />
                    <span>Unduh QR Code</span>
                  </button>
                  <button
                    onClick={() => {
                      setRegisteredTicket(null);
                      router.push('/');
                    }}
                    className="py-3 px-5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-sm transition-all cursor-pointer"
                  >
                    Selesai
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
