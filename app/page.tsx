import { Suspense } from "react";
import { connection } from "next/server";
import { Storefront } from "@/components/Storefront";
import { getStoreData } from "@/lib/storeServer";

async function StorefrontLoader() {
  await connection();
  const store = await getStoreData();
  return <Storefront content={store.content} products={store.products} />;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F6F1E8] text-[#171715]">
          <p className="font-editorial text-3xl tracking-tight">
            Doña Emiliana...
          </p>
        </div>
      }
    >
      <StorefrontLoader />
    </Suspense>
  );
}
