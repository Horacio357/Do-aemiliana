import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { OrderTrackingView } from "@/components/OrderTrackingView";
import { getStoreData } from "@/lib/storeServer";

async function OrderTrackingLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const store = await getStoreData();
  const order = store.orders.find((o) => o.id === id);

  if (!order) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F6F1E8] px-5 text-center text-[#171715]">
        <h1 className="font-editorial text-4xl">Pedido no encontrado</h1>
        <p className="mt-2 text-sm text-[#686358]">
          Verificá el enlace o volvé a la tienda principal.
        </p>
        <Link
          href="/"
          className="mt-6 bg-[#171715] px-6 py-3 text-sm text-[#F6F1E8]"
        >
          Volver a Doña Emiliana
        </Link>
      </div>
    );
  }

  return (
    <OrderTrackingView
      initialData={{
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
      }}
    />
  );
}

export default function PedidoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F6F1E8] text-[#171715]">
          <p className="font-editorial text-3xl">Cargando seguimiento...</p>
        </div>
      }
    >
      <OrderTrackingLoader params={params} />
    </Suspense>
  );
}
