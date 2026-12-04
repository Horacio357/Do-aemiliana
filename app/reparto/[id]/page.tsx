import { Suspense } from "react";
import { connection } from "next/server";
import { DriverTracker } from "@/components/DriverTracker";
import { getStoreData } from "@/lib/storeServer";

async function DriverLoader({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  await connection();
  const { id } = await params;
  const { token } = await searchParams;
  const store = await getStoreData();
  const order = store.orders.find((o) => o.id === id);

  if (!order) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#171715] px-5 text-center text-[#F6F1E8]">
        <div>
          <h1 className="font-editorial text-4xl">Pedido no encontrado</h1>
          <p className="mt-2 text-sm text-[#bdb5a8]">
            Verificá el enlace compartido desde el panel de administración.
          </p>
        </div>
      </div>
    );
  }

  if (order.driverToken && token !== order.driverToken) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#171715] px-5 text-center text-[#F6F1E8]">
        <div>
          <h1 className="font-editorial text-4xl">Acceso no autorizado</h1>
          <p className="mt-2 text-sm text-[#bdb5a8]">
            Este enlace de reparto no es válido o expiró.
          </p>
        </div>
      </div>
    );
  }

  const storeLat = store.content.storeLat ?? -26.8167;
  const storeLng = store.content.storeLng ?? -65.3167;

  return (
    <DriverTracker
      orderId={order.id}
      token={token || order.driverToken || ""}
      customerName={order.customerName}
      customerPhone={order.customerPhone}
      address={order.address || ""}
      initialLat={order.tracking?.lat ?? storeLat}
      initialLng={order.tracking?.lng ?? storeLng}
      destLat={order.tracking?.destLat}
      destLng={order.tracking?.destLng}
      initialStatus={order.status}
      initialMessages={order.driverMessages || []}
    />
  );
}

export default function RepartoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#171715] text-[#F6F1E8]">
          <p className="font-editorial text-2xl">Cargando reparto...</p>
        </div>
      }
    >
      <DriverLoader params={params} searchParams={searchParams} />
    </Suspense>
  );
}
