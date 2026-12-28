import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { isAdminAuthorized } from "@/lib/eventServer";

export async function PUT(req, context) {
  try {
    if (!isAdminAuthorized(req)) {
      return NextResponse.json(
        { error: "Tidak memiliki izin akses dashboard." },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const body = await req.json();

    const existing = await prisma.event.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Event tidak ditemukan." },
        { status: 404 }
      );
    }

    const nama = body.nama !== undefined ? String(body.nama).trim() : existing.nama;
    const tanggal = body.tanggal !== undefined ? String(body.tanggal).trim() : existing.tanggal;
    const tema = body.tema !== undefined ? String(body.tema).trim() : existing.tema;
    const kuota = body.kuota !== undefined ? Number(body.kuota) : existing.kuota;
    const jumlahSesi =
      body.jumlahSesi !== undefined
        ? Number(body.jumlahSesi)
        : existing.jumlahSesi;
    const gambar = body.gambar !== undefined ? String(body.gambar).trim() : existing.gambar;
    const isActive = body.isActive !== undefined ? Boolean(body.isActive) : existing.isActive;

    if (!nama || !tanggal || !tema) {
      return NextResponse.json(
        { error: "Nama event, tanggal event, dan tema event wajib diisi." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(kuota) || kuota < 1) {
      return NextResponse.json(
        { error: "Kuota harus berupa angka minimal 1." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(jumlahSesi) || jumlahSesi < 0) {
      return NextResponse.json(
        { error: "Jumlah sesi harus berupa angka minimal 0 (0 = tanpa sesi)." },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (isActive) {
        await tx.event.updateMany({
          where: { isActive: true, id: { not: id } },
          data: { isActive: false },
        });
      }

      return tx.event.update({
        where: { id },
        data: {
          nama,
          tanggal,
          tema,
          kuota: Math.floor(kuota),
          jumlahSesi: Math.floor(jumlahSesi),
          gambar: gambar || "/ilustrasi_bukber.png",
          isActive,
        },
        include: {
          _count: { select: { users: true } },
        },
      });
    });

    return NextResponse.json({
      message: "Event berhasil diperbarui!",
      event: {
        ...updated,
        registeredCount: updated._count?.users ?? 0,
      },
    });
  } catch (error) {
    console.error("PUT /api/events/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui event.", details: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(req, context) {
  try {
    if (!isAdminAuthorized(req)) {
      return NextResponse.json(
        { error: "Tidak memiliki izin akses dashboard." },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const totalEvents = await prisma.event.count();
    if (totalEvents <= 1) {
      return NextResponse.json(
        { error: "Minimal harus ada 1 event tersimpan. Silakan edit event ini saja." },
        { status: 400 }
      );
    }

    const target = await prisma.event.findUnique({ where: { id } });
    if (!target) {
      return NextResponse.json(
        { error: "Event tidak ditemukan." },
        { status: 404 }
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.event.delete({ where: { id } });
      if (target.isActive) {
        const nextEvent = await tx.event.findFirst({
          orderBy: { createdAt: "desc" },
        });
        if (nextEvent) {
          await tx.event.update({
            where: { id: nextEvent.id },
            data: { isActive: true },
          });
        }
      }
    });

    return NextResponse.json({ message: "Event berhasil dihapus." });
  } catch (error) {
    console.error("DELETE /api/events/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus event.", details: error.message },
      { status: 500 }
    );
  }
}
