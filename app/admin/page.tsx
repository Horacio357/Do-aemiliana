import { Suspense } from "react";
import { connection } from "next/server";
import { AdminDashboard } from "@/components/AdminDashboard";
import { isAdminAuthenticated } from "@/lib/auth";
import { getStoreData } from "@/lib/storeServer";

async function AdminLoader() {
  await connection();
  const authenticated = await isAdminAuthenticated();
  const store = await getStoreData();

  return (
    <AdminDashboard
      initialAuthenticated={authenticated}
      initialContent={store.content}
      initialProducts={store.products}
      initialOrders={authenticated ? store.orders : []}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#171715] text-[#F6F1E8]">
          <p className="font-editorial text-2xl">Cargando panel...</p>
        </div>
      }
    >
      <AdminLoader />
    </Suspense>
  );
}
