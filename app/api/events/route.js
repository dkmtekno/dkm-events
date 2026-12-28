import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getEventsWithActive, isAdminAuthorized } from "@/lib/eventServer";

export async function GET() {
  try {
    const data = await getEventsWithActive();
    return NextResponse.json(data);
  } catch (error) {
    console.error("GET /api/events error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data event.", details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(req) {
  try {
    if (!isAdminAuthorized(req)) {
      return NextResponse.json(
        { error: "Tidak memiliki izin akses dashboard." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const nama = (body.nama || "").trim();
    const tanggal = (body.tanggal || "").trim();
    const tema = (body.tema || "").trim();
    const kuota = Number(body.kuota);
    const jumlahSesi =
      body.jumlahSesi !== undefined ? Number(body.jumlahSesi) : 0;
    const gambar = (body.gambar || "/ilustrasi_bukber.png").trim();
    const isActive = body.isActive !== undefined ? Boolean(body.isActive) : true;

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

    const created = await prisma.$transaction(async (tx) => {
      if (isActive) {
        await tx.event.updateMany({
          where: { isActive: true },
          data: { isActive: false },
        });
      }

      return tx.event.create({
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

    return NextResponse.json(
      {
        message: "Event berhasil dibuat!",
        event: {
          ...created,
          registeredCount: created._count?.users ?? 0,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/events error:", error);
    return NextResponse.json(
      { error: "Gagal membuat event.", details: error.message },
      { status: 500 }
    );
  }
}
