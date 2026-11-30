import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getStoreData, saveStoreData } from "@/lib/storeServer";
import { SiteContent } from "@/lib/types";

export async function GET() {
  const store = await getStoreData();
  const isAdmin = await isAdminAuthenticated();
  return NextResponse.json({
    content: store.content,
    products: store.products,
    orders: isAdmin ? store.orders : undefined,
  });
}

export async function PUT(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  try {
    const body = (await request.json()) as { content?: Partial<SiteContent> };
    if (!body.content) {
      return NextResponse.json(
        { error: "Falta el contenido a actualizar" },
        { status: 400 }
      );
    }
    const store = await getStoreData();
    store.content = { ...store.content, ...body.content };
    await saveStoreData(store);
    return NextResponse.json({ content: store.content });
  } catch {
    return NextResponse.json(
      { error: "Error al guardar los textos" },
      { status: 500 }
    );
  }
}
