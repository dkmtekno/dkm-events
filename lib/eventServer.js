import prisma from "@/lib/prisma";
import { DEFAULT_EVENT } from "@/lib/eventUtils";

const ADMIN_PASSWORD =
  process.env.DASHBOARD_PASSWORD || "naeemadkmparamadina";

export function isAdminAuthorized(req) {
  const headerPassword = req.headers.get("x-admin-password");
  return headerPassword === ADMIN_PASSWORD;
}

export async function getEventsWithActive() {
  let events = await prisma.event.findMany({
    orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
    include: {
      _count: {
        select: { users: true },
      },
    },
  });

  if (events.length === 0) {
    const seeded = await prisma.event.create({
      data: {
        nama: DEFAULT_EVENT.nama,
        tanggal: DEFAULT_EVENT.tanggal,
        tema: DEFAULT_EVENT.tema,
        kuota: DEFAULT_EVENT.kuota,
        jumlahSesi: DEFAULT_EVENT.jumlahSesi,
        gambar: DEFAULT_EVENT.gambar,
        isActive: true,
      },
      include: {
        _count: {
          select: { users: true },
        },
      },
    });
    events = [seeded];
  }

  let activeEvent = events.find((ev) => ev.isActive) || events[0];

  if (!activeEvent.isActive) {
    activeEvent = await prisma.event.update({
      where: { id: activeEvent.id },
      data: { isActive: true },
      include: {
        _count: {
          select: { users: true },
        },
      },
    });
    events = events.map((ev) =>
      ev.id === activeEvent.id ? activeEvent : ev
    );
  }

  const formattedEvents = events.map((ev) => ({
    ...ev,
    registeredCount: ev._count?.users ?? 0,
  }));

  const formattedActive = {
    ...activeEvent,
    registeredCount: activeEvent._count?.users ?? 0,
  };

  return {
    activeEvent: formattedActive,
    events: formattedEvents,
  };
}
