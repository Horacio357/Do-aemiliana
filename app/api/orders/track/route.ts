import { NextResponse } from "next/server";
import { getStoreData, saveStoreData } from "@/lib/storeServer";

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Falta el ID de pedido" }, { status: 400 });
  }

  const store = await getStoreData();
  const order = store.orders.find((o) => o.id === id);
  if (!order) {
    return NextResponse.json(
      { error: "Pedido no encontrado" },
      { status: 404 }
    );
  }

  return NextResponse.json({
    id: order.id,
    createdAt: order.createdAt,
    customerName: order.customerName,
    deliveryMode: order.deliveryMode,
    address: order.address,
    items: order.items,
    total: order.total,
    status: order.status,
    tracking: order.tracking || {
      active: false,
      lat: store.content.storeLat ?? -26.8167,
      lng: store.content.storeLng ?? -65.3167,
    },
    storeCoords: {
      lat: store.content.storeLat ?? -26.8167,
      lng: store.content.storeLng ?? -65.3167,
    },
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      id?: string;
      token?: string;
      lat?: number;
      lng?: number;
      active?: boolean;
      markDelivered?: boolean;
      message?: { text: string; type?: "info" | "problema" };
    };

    if (!body.id || !body.token) {
      return NextResponse.json(
        { error: "ID y token son obligatorios" },
        { status: 400 }
      );
    }

    const store = await getStoreData();
    const idx = store.orders.findIndex((o) => o.id === body.id);
    if (idx === -1) {
      return NextResponse.json(
        { error: "Pedido no encontrado" },
        { status: 404 }
      );
    }

    const order = store.orders[idx];
    if (order.driverToken && order.driverToken !== body.token) {
      return NextResponse.json({ error: "Token inválido" }, { status: 403 });
    }

    const currentTracking = order.tracking || { active: false };
    const nextLat =
      typeof body.lat === "number" ? body.lat : currentTracking.lat;
    const nextLng =
      typeof body.lng === "number" ? body.lng : currentTracking.lng;

    let etaMinutes = currentTracking.etaMinutes;
    if (
      typeof nextLat === "number" &&
      typeof nextLng === "number" &&
      typeof currentTracking.destLat === "number" &&
      typeof currentTracking.destLng === "number"
    ) {
      const distKm = haversineKm(
        nextLat,
        nextLng,
        currentTracking.destLat,
        currentTracking.destLng
      );
      // Average urban delivery speed ~25 km/h + 2 min buffer
      etaMinutes = Math.max(1, Math.round((distKm / 25) * 60 + 2));
    } else if (body.active) {
      etaMinutes = etaMinutes ?? 15;
    }

    const nextMessages = [...(order.driverMessages || [])];
    if (body.message?.text?.trim()) {
      nextMessages.unshift({
        id: "MSG-" + Date.now().toString().slice(-6),
        text: body.message.text.trim(),
        type: body.message.type === "problema" ? "problema" : "info",
        createdAt: new Date().toISOString(),
      });
    }

    store.orders[idx] = {
      ...order,
      status: body.markDelivered
        ? "entregado"
        : body.active
        ? "en_camino"
        : order.status,
      tracking: {
        ...currentTracking,
        active: body.markDelivered ? false : (body.active ?? currentTracking.active),
        lat: nextLat,
        lng: nextLng,
        etaMinutes: body.markDelivered ? 0 : etaMinutes,
        updatedAt: new Date().toISOString(),
      },
      driverMessages: nextMessages,
    };

    await saveStoreData(store);
    return NextResponse.json({
      status: store.orders[idx].status,
      tracking: store.orders[idx].tracking,
      driverMessages: store.orders[idx].driverMessages,
    });
  } catch {
    return NextResponse.json(
      { error: "Error al actualizar ubicación" },
      { status: 500 }
    );
  }
}
