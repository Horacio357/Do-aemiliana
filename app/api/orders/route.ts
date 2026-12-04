import crypto from "crypto";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getStoreData, saveStoreData } from "@/lib/storeServer";
import { Order } from "@/lib/types";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const store = await getStoreData();
  return NextResponse.json({ orders: store.orders });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      customerName?: string;
      customerPhone?: string;
      deliveryMode?: "retiro" | "envio";
      address?: string;
      notes?: string;
      destLat?: number;
      destLng?: number;
      items?: Array<{ id: string; qty: number }>;
    };

    if (!body.customerName || !body.items || !body.items.length) {
      return NextResponse.json(
        { error: "Nombre y productos son obligatorios" },
        { status: 400 }
      );
    }

    const store = await getStoreData();
    const orderItems = body.items
      .map((item) => {
        const p = store.products.find((prod) => prod.id === item.id);
        if (!p) return null;
        return {
          productId: p.id,
          name: p.name,
          qty: item.qty,
          unit: p.unit || (p.combo ? "combo" : "kg"),
          unitPrice: p.price,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    if (!orderItems.length) {
      return NextResponse.json(
        { error: "No se encontraron productos válidos" },
        { status: 400 }
      );
    }

    const total = orderItems.reduce(
      (sum, item) => sum + item.unitPrice * item.qty,
      0
    );

    const storeLat = store.content.storeLat ?? -26.8167;
    const storeLng = store.content.storeLng ?? -65.3167;

    const newOrder: Order = {
      id: "PED-" + Date.now().toString().slice(-6),
      createdAt: new Date().toISOString(),
      customerName: body.customerName.trim(),
      customerPhone: (body.customerPhone || "").trim(),
      deliveryMode: body.deliveryMode === "envio" ? "envio" : "retiro",
      address: body.address?.trim() || "",
      notes: body.notes?.trim() || "",
      items: orderItems,
      total,
      status: "pendiente",
      driverToken: crypto.randomBytes(8).toString("hex"),
      tracking: {
        active: false,
        lat: storeLat,
        lng: storeLng,
        destLat:
          typeof body.destLat === "number" ? body.destLat : undefined,
        destLng:
          typeof body.destLng === "number" ? body.destLng : undefined,
      },
    };

    store.orders.unshift(newOrder);
    await saveStoreData(store);
    return NextResponse.json({ order: newOrder });
  } catch {
    return NextResponse.json(
      { error: "Error al registrar el pedido" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  try {
    const body = (await request.json()) as {
      id: string;
      status: Order["status"];
    };
    const store = await getStoreData();
    const idx = store.orders.findIndex((o) => o.id === body.id);
    if (idx === -1) {
      return NextResponse.json(
        { error: "Pedido no encontrado" },
        { status: 404 }
      );
    }
    store.orders[idx].status = body.status;
    await saveStoreData(store);
    return NextResponse.json({ orders: store.orders });
  } catch {
    return NextResponse.json(
      { error: "Error al actualizar pedido" },
      { status: 500 }
    );
  }
}
