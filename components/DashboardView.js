"use client";

import { useEffect, useState, useMemo, useCallback, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import ExcelJS from "exceljs";
import { saveAs } from "file-saver";
import Swal from "sweetalert2";
import { motion, AnimatePresence } from "framer-motion";
import { toast, Toaster } from "react-hot-toast";
import {
  ArrowDownTrayIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  UserGroupIcon,
  CheckBadgeIcon,
  XCircleIcon,
  ArrowPathIcon,
  QrCodeIcon,
  CalendarDaysIcon,
  SparklesIcon,
  PhotoIcon,
  PlusIcon,
  PencilSquareIcon,
  TrashIcon,
  CheckCircleIcon,
  ArrowTopRightOnSquareIcon,
  LockClosedIcon,
  UsersIcon,
  Squares2X2Icon,
  ClipboardDocumentCheckIcon,
  Bars3Icon,
  XMarkIcon,
  HomeIcon,
  DocumentTextIcon,
} from "@heroicons/react/24/outline";
import QrScannerModal from "./QrScannerModal";
import {
  DEFAULT_EVENT,
  PRESET_EVENT_IMAGES,
  formatEventDate,
} from "@/lib/eventUtils";

const AUTH_STORAGE_KEY = "dkm_dashboard_auth";

/**
 * Resize and compress uploaded image client-side so it fits comfortably in PostgreSQL.
 */
function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Format gambar tidak valid."));
      img.onload = () => {
        const MAX_DIM = 900;
        let { width, height } = img;
        if (width > MAX_DIM || height > MAX_DIM) {
          if (width >= height) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          } else {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);

        const isPng = file.type === "image/png";
        const outputType = isPng ? "image/png" : "image/jpeg";
        let dataUrl = canvas.toDataURL(outputType, 0.85);

        if (isPng && dataUrl.length > 650_000) {
          dataUrl = canvas.toDataURL("image/jpeg", 0.82);
        }
        resolve(dataUrl);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

const EMPTY_EVENT_FORM = {
  nama: "",
  tanggal: new Date().toISOString().split("T")[0],
  tema: "",
  kuota: 100,
  pakaiSesi: false,
  jumlahSesi: 1,
  gambar: "/ilustrasi_bukber.png",
  isActive: true,
};

export default function DashboardView({ initialSection = "dashboard" }) {
  const pathname = usePathname();
  const sectionFromPath = pathname?.startsWith("/daftar-kehadiran")
    ? "attendance"
    : pathname?.startsWith("/dashboard")
    ? "dashboard"
    : initialSection;

  const [adminPassword, setAdminPassword] = useState("");
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeSection, setActiveSection] = useState(sectionFromPath); // 'dashboard' | 'attendance'

  // Event state
  const [events, setEvents] = useState([]);
  const [activeEvent, setActiveEvent] = useState(DEFAULT_EVENT);
  const [editingEventId, setEditingEventId] = useState(null);
  const [eventForm, setEventForm] = useState(EMPTY_EVENT_FORM);
  const [savingEvent, setSavingEvent] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const eventFormRef = useRef(null);

  // Attendance state
  const [users, setUsers] = useState([]);
  const [selectedEventFilter, setSelectedEventFilter] = useState("all");
  const hasInitializedEventFilterRef = useRef(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [filters, setFilters] = useState({
    angkatan: "",
    divisi: "",
    prodi: "",
    periode: "",
    status: "",
  });

  useEffect(() => {
    if (sectionFromPath) setActiveSection(sectionFromPath);
  }, [sectionFromPath]);

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    setServerError("");
    try {
      const [eventsRes, usersRes] = await Promise.all([
        fetch("/api/events"),
        fetch("/api/form"),
      ]);

      const [eventsPayload, usersPayload] = await Promise.all([
        eventsRes.json().catch(() => ({})),
        usersRes.json().catch(() => ({})),
      ]);

      if (!eventsRes.ok || !usersRes.ok) {
        const msg =
          eventsPayload?.details ||
          eventsPayload?.error ||
          usersPayload?.details ||
          usersPayload?.error ||
          "Gagal mengambil data dari server.";
        throw new Error(msg);
      }

      const uniqueUsers = Array.from(
        new Map(usersPayload.map((user) => [user.id, user])).values()
      );

      setEvents(eventsPayload.events || []);
      const currentActive = eventsPayload.activeEvent || DEFAULT_EVENT;
      setActiveEvent(currentActive);
      setUsers(uniqueUsers);

      if (!hasInitializedEventFilterRef.current) {
        if (currentActive?.id && (currentActive.registeredCount ?? 0) > 0) {
          setSelectedEventFilter(currentActive.id);
        } else {
          setSelectedEventFilter("all");
        }
        hasInitializedEventFilterRef.current = true;
      }
    } catch (error) {
      console.error("Dashboard fetch error:", error);
      setServerError(error.message);
      Swal.fire({
        icon: "error",
        title: "Koneksi Bermasalah",
        text: error.message || "Gagal mengambil data dari server. Pastikan API & database aktif.",
        confirmButtonColor: "#3b82f6",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const savedPass = sessionStorage.getItem(AUTH_STORAGE_KEY);
    if (savedPass === "naeemadkmparamadina") {
      setAdminPassword(savedPass);
      setIsAuthorized(true);
      fetchAllData();
      return;
    }

    Swal.fire({
      title: "Area Terbatas",
      text: "Silakan masukkan password akses dashboard.",
      input: "password",
      inputPlaceholder: "Password...",
      showCancelButton: true,
      allowOutsideClick: false,
      confirmButtonText: "Buka Dashboard",
      cancelButtonText: "Kembali",
      confirmButtonColor: "#3b82f6",
      cancelButtonColor: "#64748b",
      inputAttributes: { autocapitalize: "off" },
      backdrop: `rgba(2, 6, 23, 0.9)`,
      customClass: {
        popup: "rounded-3xl border border-slate-700 bg-slate-900 text-white",
        title: "text-2xl font-bold text-white",
        input:
          "bg-slate-800 border-slate-700 text-white rounded-xl focus:ring-brand-primary",
      },
      preConfirm: (password) => {
        if (password === "naeemadkmparamadina") {
          sessionStorage.setItem(AUTH_STORAGE_KEY, password);
          setAdminPassword(password);
          setIsAuthorized(true);
          fetchAllData();
        } else {
          Swal.fire({
            icon: "error",
            title: "Akses Ditolak",
            text: "Password yang Anda masukkan salah.",
            confirmButtonColor: "#3b82f6",
          }).then(() => {
            window.location.href = "/";
          });
        }
      },
    }).then((result) => {
      if (result.dismiss === Swal.DismissReason.cancel) {
        window.location.href = "/";
      }
    });
  }, [fetchAllData]);

  const handleStartEditEvent = (ev) => {
    setEditingEventId(ev.id);
    const jumlahSesi = Number(ev.jumlahSesi) || 0;
    setEventForm({
      nama: ev.nama || "",
      tanggal: ev.tanggal || "",
      tema: ev.tema || "",
      kuota: ev.kuota ?? 100,
      pakaiSesi: jumlahSesi > 0,
      jumlahSesi: jumlahSesi > 0 ? jumlahSesi : 1,
      gambar: ev.gambar || "/ilustrasi_bukber.png",
      isActive: Boolean(ev.isActive),
    });
    setActiveSection("dashboard");
    setTimeout(() => {
      eventFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
  };

  const handleResetEventForm = () => {
    setEditingEventId(null);
    setEventForm(EMPTY_EVENT_FORM);
  };

  const handleImageFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const dataUrl = await compressImageFile(file);
      setEventForm((prev) => ({ ...prev, gambar: dataUrl }));
      toast.success("Gambar siap digunakan!");
    } catch (err) {
      toast.error(err.message || "Gagal memproses gambar.");
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  };

  const handleSaveEvent = async (e) => {
    e.preventDefault();
    setSavingEvent(true);
    try {
      const url = editingEventId
        ? `/api/events/${editingEventId}`
        : "/api/events";
      const method = editingEventId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "x-admin-password": adminPassword,
        },
        body: JSON.stringify({
          ...eventForm,
          kuota: Number(eventForm.kuota),
          jumlahSesi: eventForm.pakaiSesi
            ? Math.max(1, Number(eventForm.jumlahSesi) || 1)
            : 0,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menyimpan event.");
      }

      toast.success(
        editingEventId
          ? "Perubahan event berhasil disimpan!"
          : "Event baru berhasil dibuat!"
      );
      handleResetEventForm();
      await fetchAllData();
    } catch (err) {
      toast.error(err.message || "Terjadi kesalahan.");
    } finally {
      setSavingEvent(false);
    }
  };

  const handleActivateEvent = async (ev) => {
    try {
      const res = await fetch(`/api/events/${ev.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-admin-password": adminPassword,
        },
        body: JSON.stringify({ isActive: true }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengaktifkan event.");

      toast.success(`"${ev.nama}" sekarang menjadi event aktif!`);
      await fetchAllData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteEvent = async (ev) => {
    const confirm = await Swal.fire({
      title: `Hapus "${ev.nama}"?`,
      text: "Data peserta yang sudah terdaftar tidak akan terhapus permanen, hanya terlepas dari event ini.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Ya, Hapus",
      cancelButtonText: "Batal",
    });

    if (!confirm.isConfirmed) return;

    try {
      const res = await fetch(`/api/events/${ev.id}`, {
        method: "DELETE",
        headers: {
          "x-admin-password": adminPassword,
        },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menghapus event.");

      if (editingEventId === ev.id) {
        handleResetEventForm();
      }
      toast.success("Event berhasil dihapus.");
      await fetchAllData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleLockDashboard = () => {
    sessionStorage.removeItem(AUTH_STORAGE_KEY);
    window.location.href = "/";
  };

  // Attendance filtering
  const eventScopedUsers = useMemo(() => {
    if (selectedEventFilter === "all") return users;
    if (selectedEventFilter === "legacy") {
      return users.filter((u) => !u.eventId);
    }
    return users.filter((u) => u.eventId === selectedEventFilter);
  }, [users, selectedEventFilter]);

  const filteredUsers = useMemo(() => {
    return eventScopedUsers.filter((user) => {
      const matchSearch =
        user.nama.toLowerCase().includes(search.toLowerCase()) ||
        (user.nim && user.nim.toLowerCase().includes(search.toLowerCase()));

      const matchFilters = Object.keys(filters).every((key) => {
        if (!filters[key]) return true;
        return user[key] === filters[key];
      });

      return matchSearch && matchFilters;
    });
  }, [eventScopedUsers, search, filters]);

  const stats = useMemo(() => {
    const total = filteredUsers.length;
    const present = filteredUsers.filter((u) => u.kehadiran).length;
    const absent = total - present;
    return { total, present, absent };
  }, [filteredUsers]);

  const hasLegacyUsers = useMemo(
    () => users.some((u) => !u.eventId),
    [users]
  );

  const selectedEventObj = useMemo(() => {
    if (selectedEventFilter === "all" || selectedEventFilter === "legacy") {
      return activeEvent;
    }
    return events.find((e) => e.id === selectedEventFilter) || activeEvent;
  }, [selectedEventFilter, events, activeEvent]);

  const handleDownload = async () => {
    if (filteredUsers.length === 0) {
      toast.error("Tidak ada data untuk diunduh!");
      return;
    }

    const reportEventName =
      selectedEventFilter === "all"
        ? "Semua Event DKM Paramadina"
        : selectedEventFilter === "legacy"
        ? "Peserta Sebelumnya"
        : selectedEventObj?.nama || "Event DKM Paramadina";

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Daftar Kehadiran", {
      properties: { tabColor: { argb: "FF0066FF" } },
    });

    worksheet.mergeCells("A1:L1");
    const titleRow = worksheet.getCell("A1");
    titleRow.value = `Laporan Kehadiran - ${reportEventName}`;
    titleRow.font = {
      name: "Arial",
      size: 16,
      bold: true,
      color: { argb: "FFFFFFFF" },
    };
    titleRow.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF0066FF" },
    };
    titleRow.alignment = { vertical: "middle", horizontal: "center" };

    worksheet.mergeCells("A2:L2");
    const subtitleRow = worksheet.getCell("A2");
    subtitleRow.value = `Diekspor pada: ${new Date().toLocaleString("id-ID")}`;
    subtitleRow.font = { name: "Arial", size: 10, italic: true };
    subtitleRow.alignment = { vertical: "middle", horizontal: "right" };

    worksheet.addRow([]);

    const headers = [
      "No",
      "Nama",
      "Email",
      "NIM",
      "Status",
      "Prodi",
      "Angkatan",
      "Divisi",
      "Periode",
      "Sesi",
      "Event",
      "Kehadiran",
    ];
    const headerRow = worksheet.addRow(headers);

    headerRow.eachCell((cell) => {
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF1F2937" },
      };
      cell.font = { name: "Arial", bold: true, color: { argb: "FFFFFFFF" } };
      cell.alignment = { vertical: "middle", horizontal: "center" };
      cell.border = {
        top: { style: "thin" },
        left: { style: "thin" },
        bottom: { style: "thin" },
        right: { style: "thin" },
      };
    });

    worksheet.columns = [
      { key: "no", width: 5 },
      { key: "nama", width: 25 },
      { key: "email", width: 30 },
      { key: "nim", width: 15 },
      { key: "status", width: 15 },
      { key: "prodi", width: 25 },
      { key: "angkatan", width: 12 },
      { key: "divisi", width: 20 },
      { key: "periode", width: 15 },
      { key: "sesi", width: 10 },
      { key: "event", width: 24 },
      { key: "kehadiran", width: 15 },
    ];

    filteredUsers.forEach((u, index) => {
      const rowData = [
        index + 1,
        u.nama,
        u.email,
        u.nim || "-",
        u.status,
        u.prodi || "-",
        u.angkatan || "-",
        u.divisi || "-",
        u.periode || "-",
        u.sesi ? `Sesi ${u.sesi}` : "-",
        u.event?.nama || "-",
        u.kehadiran ? "Hadir" : "Belum Hadir",
      ];
      const row = worksheet.addRow(rowData);

      row.eachCell((cell, colNumber) => {
        if (colNumber === 1 || colNumber === 4 || colNumber === 12) {
          cell.alignment = { vertical: "middle", horizontal: "center" };
        } else {
          cell.alignment = { vertical: "middle", horizontal: "left" };
        }

        cell.border = {
          top: { style: "thin", color: { argb: "FFD1D5DB" } },
          left: { style: "thin", color: { argb: "FFD1D5DB" } },
          bottom: { style: "thin", color: { argb: "FFD1D5DB" } },
          right: { style: "thin", color: { argb: "FFD1D5DB" } },
        };

        if (colNumber === 12) {
          cell.font = {
            bold: true,
            color: { argb: u.kehadiran ? "FF047857" : "FFEF4444" },
          };
          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: u.kehadiran ? "FFD1FAE5" : "FFFEE2E2" },
          };
        }
      });
    });

    worksheet.addRow([]);
    worksheet.addRow([]);

    const summaryStartRow = worksheet.lastRow.number + 1;
    worksheet.mergeCells(`B${summaryStartRow}:D${summaryStartRow}`);
    const sumTitle = worksheet.getCell(`B${summaryStartRow}`);
    sumTitle.value = "Ringkasan Kehadiran";
    sumTitle.font = { name: "Arial", size: 12, bold: true };
    sumTitle.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFF3F4F6" },
    };
    sumTitle.alignment = { vertical: "middle", horizontal: "center" };
    sumTitle.border = {
      top: { style: "medium" },
      bottom: { style: "medium" },
      left: { style: "medium" },
      right: { style: "medium" },
    };

    worksheet.getCell(`B${summaryStartRow + 1}`).value = "Total Peserta";
    const totalVal = worksheet.getCell(`D${summaryStartRow + 1}`);
    totalVal.value = stats.total;
    totalVal.font = { bold: true };
    totalVal.alignment = { horizontal: "center" };

    worksheet.getCell(`B${summaryStartRow + 2}`).value = "Hadir";
    const hadirVal = worksheet.getCell(`D${summaryStartRow + 2}`);
    hadirVal.value = stats.present;
    hadirVal.font = { bold: true, color: { argb: "FF047857" } };
    hadirVal.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFD1FAE5" },
    };
    hadirVal.alignment = { horizontal: "center" };

    worksheet.getCell(`B${summaryStartRow + 3}`).value = "Belum Hadir";
    const absenVal = worksheet.getCell(`D${summaryStartRow + 3}`);
    absenVal.value = stats.absent;
    absenVal.font = { bold: true, color: { argb: "FFEF4444" } };
    absenVal.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFFEE2E2" },
    };
    absenVal.alignment = { horizontal: "center" };

    for (let i = 1; i <= 3; i++) {
      worksheet.mergeCells(`B${summaryStartRow + i}:C${summaryStartRow + i}`);
      const labelCell = worksheet.getCell(`B${summaryStartRow + i}`);
      const valCell = worksheet.getCell(`D${summaryStartRow + i}`);
      labelCell.font = { bold: true };
      [labelCell, valCell].forEach((c) => {
        c.border = {
          top: { style: "thin" },
          bottom: { style: "thin" },
          left: { style: "thin" },
          right: { style: "thin" },
        };
      });
    }

    const buffer = await workbook.xlsx.writeBuffer();
    const now = new Date();
    const safeEventSlug = reportEventName
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_|_$/g, "");
    const fileName = `Laporan_Kehadiran_${safeEventSlug}_${
      now.toISOString().split("T")[0]
    }.xlsx`;
    saveAs(new Blob([buffer]), fileName);

    Swal.fire({
      icon: "success",
      title: "Laporan Diunduh!",
      text: "Laporan kehadiran berhasil digenerate dan diunduh.",
      confirmButtonColor: "#0066FF",
    });
  };

  const updateAttendance = async (id, nim, kehadiran) => {
    try {
      const response = await fetch("/api/updateAttendance", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, nim, kehadiran }),
      });

      if (!response.ok) throw new Error("Gagal memperbarui kehadiran");

      setUsers((prev) =>
        prev.map((user) =>
          user.id === id ? { ...user, kehadiran } : user
        )
      );

      toast.success("Status kehadiran diperbarui!", {
        icon: "✅",
        style: {
          borderRadius: "12px",
          background: "#1e293b",
          color: "#fff",
        },
      });
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Gagal Update",
        text: "Terjadi kesalahan saat memperbarui status.",
      });
    }
  };

  const handleAttendanceRecorded = (updatedUser) => {
    setUsers((prev) => {
      const exists = prev.some((u) => u.id === updatedUser.id);
      if (exists) {
        return prev.map((u) =>
          u.id === updatedUser.id ? { ...u, kehadiran: true } : u
        );
      }
      return [updatedUser, ...prev];
    });

    toast.success(`${updatedUser.nama} berhasil dicatat hadir!`, {
      icon: "✅",
      style: {
        borderRadius: "12px",
        background: "#065f46",
        color: "#fff",
      },
    });
  };

  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-brand-primary/15 border border-brand-primary/20 flex items-center justify-center p-2">
          <img
            src="/icon_dkm.png"
            alt="DKM"
            className="w-full h-full object-contain"
          />
        </div>
        <div className="flex items-center gap-2 text-slate-400 text-sm">
          <ArrowPathIcon className="w-4 h-4 animate-spin" />
          <span>Memuat dashboard...</span>
        </div>
      </div>
    );
  }

  const activeQuotaUsed = activeEvent?.registeredCount ?? 0;
  const activeQuotaTotal = activeEvent?.kuota ?? 100;
  const activeQuotaRemaining = Math.max(0, activeQuotaTotal - activeQuotaUsed);
  const quotaPercent = Math.min(
    100,
    Math.round((activeQuotaUsed / Math.max(1, activeQuotaTotal)) * 100)
  );

  const navItems = [
    {
      id: "dashboard",
      label: "Dashboard",
      description: "Kelola Event & Gambar",
      href: "/dashboard",
      icon: Squares2X2Icon,
    },
    {
      id: "attendance",
      label: "Daftar Kehadiran",
      description: "Peserta & Scan QR",
      href: "/daftar-kehadiran",
      icon: ClipboardDocumentCheckIcon,
      badge: users.length,
    },
  ];

  const SidebarContent = ({ onNavigate }) => (
    <div className="flex flex-col h-full p-5 justify-between">
      <div className="space-y-6">
        {/* Brand */}
        <div className="flex items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-brand-primary/15 border border-brand-primary/20 flex items-center justify-center p-1.5">
              <img
                src="/icon_dkm.png"
                alt="DKM"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <p className="font-bold text-slate-900 dark:text-white leading-tight">
                DKM Events
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Admin Panel
              </p>
            </div>
          </div>
          {onNavigate && (
            <button
              type="button"
              onClick={onNavigate}
              className="lg:hidden p-2 rounded-xl text-slate-400 hover:bg-slate-800"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Active Event Summary Mini Card */}
        <div className="p-3.5 rounded-2xl bg-gradient-to-br from-brand-primary/10 to-amber-500/5 border border-brand-primary/20 space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-500">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Event Aktif
            </span>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {activeQuotaUsed}/{activeQuotaTotal}
            </span>
          </div>
          <p className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1">
            {activeEvent?.nama}
          </p>
          <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-brand-primary rounded-full transition-all"
              style={{ width: `${quotaPercent}%` }}
            />
          </div>
        </div>

        {/* Main Navigation */}
        <div className="space-y-1.5">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Menu Utama
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => {
                  setActiveSection(item.id);
                  if (onNavigate) onNavigate();
                }}
                className={`flex items-center justify-between gap-3 px-3.5 py-3 rounded-2xl transition-all ${
                  isActive
                    ? "bg-brand-primary text-white shadow-lg shadow-brand-primary/25"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/70"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Icon className="w-5 h-5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold leading-tight truncate">
                      {item.label}
                    </p>
                    <p
                      className={`text-[11px] truncate ${
                        isActive
                          ? "text-blue-100"
                          : "text-slate-400 dark:text-slate-500"
                      }`}
                    >
                      {item.description}
                    </p>
                  </div>
                </div>
                {item.badge !== undefined && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        {/* Public Pages Links */}
        <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Halaman Publik
          </p>
          <Link
            href="/"
            className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/70 transition"
          >
            <span className="flex items-center gap-2.5">
              <HomeIcon className="w-4 h-4 text-slate-400" />
              <span>Halaman Utama</span>
            </span>
            <ArrowTopRightOnSquareIcon className="w-3.5 h-3.5 text-slate-400" />
          </Link>
          <Link
            href="/regristrasi"
            className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/70 transition"
          >
            <span className="flex items-center gap-2.5">
              <DocumentTextIcon className="w-4 h-4 text-slate-400" />
              <span>Form Registrasi</span>
            </span>
            <ArrowTopRightOnSquareIcon className="w-3.5 h-3.5 text-slate-400" />
          </Link>
        </div>
      </div>

      {/* Bottom Lock Button */}
      <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={handleLockDashboard}
          className="w-full px-3.5 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/20 text-sm font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <LockClosedIcon className="w-4 h-4" />
          <span>Kunci Dashboard</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-['Outfit'] flex flex-col lg:flex-row">
      <Toaster position="top-right" />

      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-72 shrink-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-r border-slate-200 dark:border-slate-800 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Top Navbar */}
      <header className="lg:hidden sticky top-0 z-30 bg-white/85 dark:bg-slate-900/90 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
            aria-label="Buka Menu"
          >
            <Bars3Icon className="w-5 h-5" />
          </button>
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
              {activeSection === "dashboard" ? "Dashboard Event" : "Daftar Kehadiran"}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[200px]">
              {activeEvent?.nama}
            </p>
          </div>
        </div>

        <button
          onClick={fetchAllData}
          className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
          title="Refresh Data"
        >
          <ArrowPathIcon
            className={`w-5 h-5 ${loading ? "animate-spin" : ""}`}
          />
        </button>
      </header>

      {/* Mobile Slide-Over Sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", damping: 28, stiffness: 280 }}
              className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full shadow-2xl border-r border-slate-200 dark:border-slate-800 z-10"
            >
              <SidebarContent onNavigate={() => setSidebarOpen(false)} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 md:p-8 lg:p-10">
        <div className="max-w-6xl mx-auto space-y-8">
          {/* Page Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <motion.div
              initial={{ opacity: 0, x: -15 }}
              animate={{ opacity: 1, x: 0 }}
            >
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-primary/10 text-brand-primary text-xs font-semibold mb-2 border border-brand-primary/20">
                <SparklesIcon className="w-3.5 h-3.5" />
                <span>Panel Pengelola DKM Paramadina</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                {activeSection === "dashboard"
                  ? "Dashboard Pengaturan Event"
                  : "Daftar Kehadiran Peserta"}
              </h1>
              <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
                {activeSection === "dashboard"
                  ? "Tambah dan ubah nama event, tanggal, tema, kuota peserta, serta gambar panel kiri registrasi."
                  : "Pantau peserta terdaftar, scan QR tiket kehadiran, dan ekspor laporan Excel."}
              </p>
            </motion.div>

            <button
              onClick={fetchAllData}
              className="hidden lg:inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors shadow-sm cursor-pointer text-sm font-medium text-slate-700 dark:text-slate-200 self-start sm:self-auto"
              title="Refresh Semua Data"
            >
              <ArrowPathIcon
                className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
              />
              <span>Refresh</span>
            </button>
          </div>

          {serverError && (
            <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-bold">Gagal terhubung ke server/database</p>
                <p className="text-xs opacity-90 mt-0.5">{serverError}</p>
              </div>
              <button
                onClick={fetchAllData}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-500 transition cursor-pointer shrink-0"
              >
                Coba Lagi
              </button>
            </div>
          )}

          {/* SECTION: DASHBOARD (Event Configuration + Active Event Banner) */}
          {activeSection === "dashboard" && (
            <div className="space-y-6">
              {/* Active Event Banner */}
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass rounded-3xl p-5 md:p-6 shadow-xl border border-brand-primary/20 bg-gradient-to-r from-blue-600/5 via-transparent to-amber-500/5"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="flex items-start sm:items-center gap-4">
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden bg-slate-900 border border-white/10 shrink-0 flex items-center justify-center p-1.5">
                      <img
                        src={activeEvent?.gambar || "/ilustrasi_bukber.png"}
                        alt={activeEvent?.nama || "Event Aktif"}
                        className="w-full h-full object-contain rounded-xl"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          Event Aktif
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                          <CalendarDaysIcon className="w-4 h-4 text-brand-primary" />
                          {formatEventDate(activeEvent?.tanggal)}
                        </span>
                      </div>
                      <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                        {activeEvent?.nama}
                      </h2>
                      <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2 max-w-2xl">
                        {activeEvent?.tema}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row md:flex-col items-stretch sm:items-center md:items-end justify-between gap-3 min-w-[230px]">
                    <div className="w-full">
                      <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                        <span className="text-slate-500 dark:text-slate-400">
                          Kuota Terisi
                        </span>
                        <span className="text-slate-900 dark:text-white">
                          {activeQuotaUsed} / {activeQuotaTotal} (Sisa{" "}
                          {activeQuotaRemaining})
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            quotaPercent >= 90
                              ? "bg-rose-500"
                              : quotaPercent >= 70
                              ? "bg-amber-500"
                              : "bg-brand-primary"
                          }`}
                          style={{ width: `${quotaPercent}%` }}
                        />
                      </div>
                    </div>

                    {activeEvent?.id && (
                      <button
                        onClick={() => handleStartEditEvent(activeEvent)}
                        className="px-4 py-2 rounded-xl bg-brand-primary/10 hover:bg-brand-primary/20 text-brand-primary text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
                      >
                        <PencilSquareIcon className="w-4 h-4" />
                        <span>Edit Event Aktif Ini</span>
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>

              <section ref={eventFormRef} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Event Form */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="lg:col-span-7 glass rounded-3xl p-6 md:p-8 shadow-xl"
                >
                  <div className="flex items-center justify-between gap-3 mb-6">
                    <div>
                      <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                        {editingEventId ? "Edit Event" : "Buat Event Baru"}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Atur nama, tanggal, tema, kuota, serta gambar panel kiri halaman registrasi.
                      </p>
                    </div>
                    {editingEventId && (
                      <button
                        type="button"
                        onClick={handleResetEventForm}
                        className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <PlusIcon className="w-4 h-4" />
                        <span>Buat Baru</span>
                      </button>
                    )}
                  </div>

                  <form onSubmit={handleSaveEvent} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                        Nama Event <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={eventForm.nama}
                        onChange={(e) =>
                          setEventForm((prev) => ({
                            ...prev,
                            nama: e.target.value,
                          }))
                        }
                        placeholder="Contoh: Kajian Akbar Ramadhan 1448 H"
                        className="w-full px-4 py-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-brand-primary outline-none text-slate-900 dark:text-white text-sm"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                          Tanggal Event <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="date"
                          value={eventForm.tanggal}
                          onChange={(e) =>
                            setEventForm((prev) => ({
                              ...prev,
                              tanggal: e.target.value,
                            }))
                          }
                          className="w-full px-4 py-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-brand-primary outline-none text-slate-900 dark:text-white text-sm"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                          Kuota Peserta <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={100000}
                          value={eventForm.kuota}
                          onChange={(e) =>
                            setEventForm((prev) => ({
                              ...prev,
                              kuota: e.target.value,
                            }))
                          }
                          placeholder="Contoh: 150"
                          className="w-full px-4 py-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-brand-primary outline-none text-slate-900 dark:text-white text-sm"
                          required
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                            Sesi Event
                          </label>
                          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={eventForm.pakaiSesi}
                              onChange={(e) =>
                                setEventForm((prev) => ({
                                  ...prev,
                                  pakaiSesi: e.target.checked,
                                }))
                              }
                              className="w-3.5 h-3.5 rounded accent-brand-primary cursor-pointer"
                            />
                            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                              Aktifkan
                            </span>
                          </label>
                        </div>
                        {eventForm.pakaiSesi ? (
                          <>
                            <input
                              type="number"
                              min={1}
                              max={50}
                              value={eventForm.jumlahSesi}
                              onChange={(e) =>
                                setEventForm((prev) => ({
                                  ...prev,
                                  jumlahSesi: e.target.value,
                                }))
                              }
                              placeholder="Contoh: 3"
                              className="w-full px-4 py-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-brand-primary outline-none text-slate-900 dark:text-white text-sm"
                              required
                            />
                            <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1.5">
                              Peserta memilih Sesi 1 s/d Sesi {Number(eventForm.jumlahSesi) || 1} saat mendaftar.
                            </p>
                          </>
                        ) : (
                          <div className="h-[46px] flex items-center px-4 rounded-xl bg-slate-100/70 dark:bg-slate-800/50 border border-dashed border-slate-200 dark:border-slate-700 text-[11px] text-slate-500 dark:text-slate-400">
                            Sesi nonaktif.
                          </div>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                        Tema Event <span className="text-rose-500">*</span>
                      </label>
                      <textarea
                        rows={2}
                        value={eventForm.tema}
                        onChange={(e) =>
                          setEventForm((prev) => ({
                            ...prev,
                            tema: e.target.value,
                          }))
                        }
                        placeholder="Contoh: Membangun Generasi Muda Berkarakter Qur'ani di Era Digital"
                        className="w-full px-4 py-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-brand-primary outline-none text-slate-900 dark:text-white text-sm resize-none"
                        required
                      />
                    </div>

                    {/* Left Panel Image Selector */}
                    <div className="space-y-3 pt-1">
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        Gambar Panel Sebelah Kiri (Form Registrasi)
                      </label>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-brand-primary rounded-2xl p-4 cursor-pointer transition bg-white/50 dark:bg-slate-800/40 text-center">
                          <PhotoIcon className="w-7 h-7 text-brand-primary mb-1.5" />
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            {uploadingImage
                              ? "Memproses gambar..."
                              : "Unggah Gambar Baru"}
                          </span>
                          <span className="text-[11px] text-slate-400 mt-0.5">
                            PNG, JPG, WEBP (otomatis dikompres)
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleImageFileChange}
                            className="hidden"
                          />
                        </label>

                        <div className="flex flex-col justify-between gap-2">
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            Atau pilih gambar bawaan:
                          </span>
                          <div className="grid grid-cols-4 gap-2">
                            {PRESET_EVENT_IMAGES.map((preset) => (
                              <button
                                key={preset.src}
                                type="button"
                                onClick={() =>
                                  setEventForm((prev) => ({
                                    ...prev,
                                    gambar: preset.src,
                                  }))
                                }
                                title={preset.label}
                                className={`aspect-square rounded-xl p-1 border bg-slate-900/80 transition cursor-pointer overflow-hidden ${
                                  eventForm.gambar === preset.src
                                    ? "border-brand-primary ring-2 ring-brand-primary/30"
                                    : "border-slate-200 dark:border-slate-700 hover:border-slate-400"
                                }`}
                              >
                                <img
                                  src={preset.src}
                                  alt={preset.label}
                                  className="w-full h-full object-contain"
                                />
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <input
                        type="text"
                        value={
                          eventForm.gambar.startsWith("data:")
                            ? ""
                            : eventForm.gambar
                        }
                        onChange={(e) =>
                          setEventForm((prev) => ({
                            ...prev,
                            gambar: e.target.value,
                          }))
                        }
                        placeholder={
                          eventForm.gambar.startsWith("data:")
                            ? "Gambar kustom terunggah (isi URL di sini jika ingin mengganti dengan tautan)"
                            : "Atau masukkan URL gambar (contoh: /ilustrasi_bukber.png)"
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-brand-primary outline-none text-slate-900 dark:text-white text-xs"
                      />
                    </div>

                    <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={eventForm.isActive}
                        onChange={(e) =>
                          setEventForm((prev) => ({
                            ...prev,
                            isActive: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 rounded text-brand-primary focus:ring-brand-primary"
                      />
                      <span className="text-sm text-slate-700 dark:text-slate-200 font-medium">
                        Jadikan sebagai Event Aktif (ditampilkan di halaman pendaftaran)
                      </span>
                    </label>

                    <div className="pt-2 flex flex-wrap gap-3">
                      <button
                        type="submit"
                        disabled={savingEvent || uploadingImage}
                        className="flex-1 btn-vibrant disabled:opacity-60 text-white font-semibold py-3 px-6 rounded-xl shadow-lg transition cursor-pointer inline-flex items-center justify-center gap-2"
                      >
                        {savingEvent ? (
                          <>
                            <ArrowPathIcon className="w-4 h-4 animate-spin" />
                            <span>Menyimpan...</span>
                          </>
                        ) : (
                          <>
                            <CheckCircleIcon className="w-5 h-5" />
                            <span>
                              {editingEventId
                                ? "Simpan Perubahan Event"
                                : "Simpan Event Baru"}
                            </span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </motion.div>

                {/* Right Column: Live Preview + Saved Events List */}
                <div className="lg:col-span-5 space-y-6">
                  {/* Live Preview */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="glass rounded-3xl p-5 shadow-xl space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Preview Panel Kiri Registrasi
                      </span>
                      <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-brand-primary/10 text-brand-primary font-semibold">
                        Live Preview
                      </span>
                    </div>

                    <div className="rounded-2xl bg-gradient-to-br from-neutral-900 via-neutral-950 to-black p-6 text-white relative overflow-hidden border border-white/10">
                      <div className="absolute top-0 right-0 w-36 h-36 bg-brand-primary/15 rounded-full -mr-16 -mt-16 blur-2xl" />
                      <div className="relative z-10 space-y-4">
                        <img
                          src="/logo_dkm_paramadina.png"
                          alt="Logo DKM"
                          className="h-7 w-auto brightness-0 invert opacity-90"
                        />

                        <div className="relative aspect-square max-w-[180px] mx-auto bg-white/5 rounded-2xl p-3 border border-white/10 flex items-center justify-center">
                          <img
                            src={eventForm.gambar || "/ilustrasi_bukber.png"}
                            alt="Preview Gambar Event"
                            className="w-full h-full object-contain rounded-xl"
                          />
                        </div>

                        <div className="space-y-1.5 text-center">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/10 text-[11px] text-amber-300 font-medium">
                            <CalendarDaysIcon className="w-3.5 h-3.5" />
                            {formatEventDate(eventForm.tanggal)}
                          </span>
                          <h4 className="text-lg font-bold tracking-tight">
                            {eventForm.nama || "Nama Event Anda"}
                          </h4>
                          <p className="text-xs text-neutral-300 font-light line-clamp-2">
                            {eventForm.tema ||
                              "Tema event akan tampil di sini pada halaman registrasi."}
                          </p>
                        </div>
                      </div>
                    </div>
                  </motion.div>

                  {/* Saved Events List */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="glass rounded-3xl p-5 md:p-6 shadow-xl space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-slate-900 dark:text-white">
                        Daftar Event ({events.length})
                      </h3>
                      <span className="text-xs text-slate-400">
                        Aktifkan / Edit / Hapus
                      </span>
                    </div>

                    <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                      {events.map((ev) => (
                        <div
                          key={ev.id}
                          className={`p-3.5 rounded-2xl border transition-all flex items-start gap-3 ${
                            ev.isActive
                              ? "bg-brand-primary/5 border-brand-primary/40"
                              : "bg-white/60 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800"
                          }`}
                        >
                          <div className="w-12 h-12 rounded-xl bg-slate-900 border border-white/10 shrink-0 overflow-hidden flex items-center justify-center p-1">
                            <img
                              src={ev.gambar || "/ilustrasi_bukber.png"}
                              alt={ev.nama}
                              className="w-full h-full object-contain"
                            />
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="font-bold text-sm text-slate-900 dark:text-white truncate">
                                {ev.nama}
                              </p>
                              {ev.isActive && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
                                  Aktif
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              {formatEventDate(ev.tanggal)}
                            </p>
                            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 flex items-center gap-1">
                              <UsersIcon className="w-3.5 h-3.5 text-brand-primary" />
                              <span>
                                {ev.registeredCount ?? 0} / {ev.kuota} peserta
                              </span>
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              {Number(ev.jumlahSesi) > 0
                                ? `${ev.jumlahSesi} sesi`
                                : "Tanpa sesi"}
                            </p>
                          </div>

                          <div className="flex flex-col gap-1.5 shrink-0">
                            {!ev.isActive && (
                              <button
                                type="button"
                                onClick={() => handleActivateEvent(ev)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold cursor-pointer"
                              >
                                Aktifkan
                              </button>
                            )}
                            <div className="flex items-center gap-1 justify-end">
                              <button
                                type="button"
                                onClick={() => handleStartEditEvent(ev)}
                                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                                title="Edit Event"
                              >
                                <PencilSquareIcon className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteEvent(ev)}
                                className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 cursor-pointer"
                                title="Hapus Event"
                              >
                                <TrashIcon className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                </div>
              </section>
            </div>
          )}

          {/* SECTION: DAFTAR KEHADIRAN */}
          {activeSection === "attendance" && (
            <section className="space-y-6">
              {/* Action Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <select
                  value={selectedEventFilter}
                  onChange={(e) => setSelectedEventFilter(e.target.value)}
                  className="px-4 py-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-900 dark:text-white outline-none focus:border-brand-primary"
                >
                  <option value="all">Semua Event ({users.length})</option>
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.nama} {ev.isActive ? "(Aktif)" : ""} (
                      {ev.registeredCount ?? 0})
                    </option>
                  ))}
                  {hasLegacyUsers && (
                    <option value="legacy">Peserta Lama (Tanpa Event)</option>
                  )}
                </select>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => setIsScannerOpen(true)}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-3 rounded-xl flex items-center gap-2 font-semibold transition shadow-lg shadow-emerald-600/25 active:scale-95 cursor-pointer ring-2 ring-emerald-400/20"
                    title="Scan QR Tiket Kehadiran"
                  >
                    <QrCodeIcon className="w-5 h-5" />
                    <span>Scan QR Kehadiran</span>
                  </button>

                  <button
                    onClick={handleDownload}
                    className="btn-vibrant text-white px-5 py-3 rounded-xl flex items-center gap-2 font-semibold transition shadow-lg active:scale-95 cursor-pointer"
                  >
                    <ArrowDownTrayIcon className="w-5 h-5" />
                    <span>Ekspor Laporan</span>
                  </button>
                </div>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <StatCard
                  title="Total Peserta"
                  value={stats.total}
                  icon={<UserGroupIcon className="w-6 h-6" />}
                  color="bg-blue-500"
                />
                <StatCard
                  title="Hadir"
                  value={stats.present}
                  icon={<CheckBadgeIcon className="w-6 h-6" />}
                  color="bg-emerald-500"
                />
                <StatCard
                  title="Belum Hadir"
                  value={stats.absent}
                  icon={<XCircleIcon className="w-6 h-6" />}
                  color="bg-rose-500"
                />
              </div>

              {/* Filters and Table Section */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass rounded-3xl overflow-hidden shadow-xl"
              >
                {/* Filter Bar */}
                <div className="p-6 md:p-8 bg-white/50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800">
                  <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                    <div className="lg:col-span-2 relative group">
                      <MagnifyingGlassIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-brand-primary transition-colors" />
                      <input
                        type="text"
                        placeholder="Cari Nama atau NIM..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full pl-12 pr-4 py-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-brand-primary outline-none transition-all text-slate-900 dark:text-white"
                      />
                    </div>

                    {["status", "prodi", "angkatan", "divisi"].map(
                      (filterKey) => (
                        <div key={filterKey} className="relative group">
                          <FunnelIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                          <select
                            className="w-full pl-11 pr-4 py-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 appearance-none focus:border-brand-primary outline-none transition-all text-slate-900 dark:text-white capitalize"
                            value={filters[filterKey]}
                            onChange={(e) =>
                              setFilters((prev) => ({
                                ...prev,
                                [filterKey]: e.target.value,
                              }))
                            }
                          >
                            <option value="">Semua {filterKey}</option>
                            {[
                              ...new Set(
                                eventScopedUsers
                                  .map((u) => u[filterKey])
                                  .filter(Boolean)
                              ),
                            ]
                              .sort()
                              .map((value) => (
                                <option key={value} value={value}>
                                  {value}
                                </option>
                              ))}
                          </select>
                        </div>
                      )
                    )}
                  </div>
                </div>

                {/* Table Container */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 font-semibold text-sm uppercase tracking-wider">
                      <tr>
                        <th className="px-6 py-5">No</th>
                        <th className="px-6 py-5">Identitas Peserta</th>
                        <th className="px-6 py-5 text-center">Status</th>
                        <th className="px-6 py-5">Detail / Prodi</th>
                        {selectedEventFilter === "all" && (
                          <th className="px-6 py-5">Event</th>
                        )}
                        <th className="px-6 py-5 text-center">Sesi</th>
                        <th className="px-6 py-5 text-center">Kehadiran</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      <AnimatePresence>
                        {filteredUsers.length > 0 ? (
                          filteredUsers.map((user, index) => (
                            <motion.tr
                              key={user.id}
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              className="group hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors"
                            >
                              <td className="px-6 py-4 text-slate-400 font-medium">
                                {index + 1}
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex flex-col">
                                  <span className="font-bold text-slate-900 dark:text-white">
                                    {user.nama}
                                  </span>
                                  <span className="text-xs text-slate-500 font-mono tracking-tight">
                                    {user.nim || "N/A"}
                                  </span>
                                </div>
                              </td>
                              <td className="px-6 py-4 text-center">
                                <span
                                  className={`inline-flex px-3 py-1 rounded-full text-xs font-bold ${
                                    user.status === "Mahasiswa"
                                      ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                                      : user.status === "Panitia"
                                      ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                                      : "bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300"
                                  }`}
                                >
                                  {user.status}
                                </span>
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex flex-col text-sm">
                                  <span className="text-slate-700 dark:text-slate-300">
                                    {user.prodi || "-"}
                                  </span>
                                  {user.angkatan && (
                                    <span className="text-xs text-slate-400">
                                      Angkatan {user.angkatan}
                                    </span>
                                  )}
                                  {user.divisi && (
                                    <span className="text-xs text-slate-400">
                                      Divisi {user.divisi}
                                    </span>
                                  )}
                                  {user.periode && (
                                    <span className="text-xs text-slate-400">
                                      Periode {user.periode}
                                    </span>
                                  )}
                                </div>
                              </td>
                              {selectedEventFilter === "all" && (
                                <td className="px-6 py-4">
                                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                                    {user.event?.nama || "Event Sebelumnya"}
                                  </span>
                                </td>
                              )}
                              <td className="px-6 py-4 text-center">
                                <span className="inline-flex px-3 py-1 rounded-full text-xs font-medium bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400">
                                  {user.sesi ? `Sesi ${user.sesi}` : "-"}
                                </span>
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex justify-center">
                                  <button
                                    onClick={() =>
                                      updateAttendance(
                                        user.id,
                                        user.nim,
                                        !user.kehadiran
                                      )
                                    }
                                    className={`w-12 h-6 rounded-full relative transition-colors duration-300 flex items-center p-1 cursor-pointer ${
                                      user.kehadiran
                                        ? "bg-emerald-500"
                                        : "bg-slate-300 dark:bg-slate-700"
                                    }`}
                                  >
                                    <motion.div
                                      animate={{ x: user.kehadiran ? 24 : 0 }}
                                      className="w-4 h-4 rounded-full bg-white shadow-sm"
                                    />
                                  </button>
                                </div>
                              </td>
                            </motion.tr>
                          ))
                        ) : (
                          <tr>
                            <td
                              colSpan={selectedEventFilter === "all" ? 7 : 6}
                              className="px-6 py-20 text-center"
                            >
                              <div className="flex flex-col items-center">
                                <MagnifyingGlassIcon className="w-12 h-12 text-slate-200 mb-4" />
                                <p className="text-slate-500 font-medium">
                                  Tidak ada data yang cocok dengan kriteria Anda.
                                </p>
                                <button
                                  onClick={() => {
                                    setSearch("");
                                    setFilters({
                                      angkatan: "",
                                      divisi: "",
                                      prodi: "",
                                      periode: "",
                                      status: "",
                                    });
                                  }}
                                  className="mt-4 text-brand-primary font-bold hover:underline cursor-pointer"
                                >
                                  Reset Filter
                                </button>
                              </div>
                            </td>
                          </tr>
                        )}
                      </AnimatePresence>
                    </tbody>
                  </table>
                </div>
              </motion.div>
            </section>
          )}
        </div>
      </main>

      {/* Modal Scanner QR Code */}
      <QrScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onAttendanceRecorded={handleAttendanceRecorded}
        users={users}
      />
    </div>
  );
}

function StatCard({ title, value, icon, color }) {
  return (
    <motion.div
      initial={{ scale: 0.95, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className="glass p-6 rounded-3xl flex items-center space-x-5 shadow-lg relative overflow-hidden group"
    >
      <div
        className={`p-4 rounded-2xl ${color} text-white transition-transform group-hover:scale-110 duration-500 shadow-lg shadow-black/10`}
      >
        {icon}
      </div>
      <div>
        <h4 className="text-slate-500 dark:text-slate-400 text-sm font-medium uppercase tracking-wider">
          {title}
        </h4>
        <p className="text-3xl font-extrabold text-slate-900 dark:text-white leading-none mt-1">
          {value}
        </p>
      </div>
      <div
        className={`absolute top-0 right-0 w-24 h-24 ${color} opacity-[0.03] rounded-full -mr-12 -mt-12 blur-2xl group-hover:scale-150 transition-transform duration-700`}
      />
    </motion.div>
  );
}
