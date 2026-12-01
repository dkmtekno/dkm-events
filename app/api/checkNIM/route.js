import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getEventsWithActive } from "@/lib/eventServer";

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const nim = searchParams.get("nim");
    let eventId = searchParams.get("eventId");

    if (!nim) {
      return NextResponse.json({ error: "NIM tidak valid" }, { status: 400 });
    }

    if (!eventId) {
      const { activeEvent } = await getEventsWithActive();
      eventId = activeEvent?.id ?? null;
    }

    const existingUser = await prisma.user.findFirst({
      where: {
        nim,
        eventId: eventId || null,
      },
    });

    return NextResponse.json({ exists: !!existingUser });
  } catch (error) {
    console.error("Error checking NIM:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat mengecek NIM" },
      { status: 500 }
    );
  }
}
