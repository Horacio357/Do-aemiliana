import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getStoreData, saveStoreData } from "@/lib/storeServer";
import { Product } from "@/lib/types";

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  try {
    const body = (await request.json()) as Partial<Product>;
    if (!body.name || typeof body.price !== "number" || !body.category) {
      return NextResponse.json(
        { error: "Nombre, categoría y precio son obligatorios" },
        { status: 400 }
      );
    }
    const store = await getStoreData();
    const id =
      body.id ||
      body.name
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") +
        "-" +
        Date.now().toString().slice(-4);

    const newProduct: Product = {
      id,
      name: body.name,
      category: body.category,
      price: Math.max(0, Math.round(body.price)),
      image: body.image || "/images/bife.jpg",
      tag: body.tag || "Selección del día",
      description: body.description || "",
      uses: Array.isArray(body.uses) ? body.uses : ["Parrilla"],
      detail: body.detail || body.description || "",
      tip: body.tip || "Consultanos por el punto o grosor que preferís.",
      defaultWeight: body.defaultWeight || 1,
      unit: body.unit || "kg",
      combo: body.category === "Combos",
      inStock: body.inStock ?? true,
      featured: body.featured ?? false,
    };

    store.products.unshift(newProduct);
    await saveStoreData(store);
    return NextResponse.json({ product: newProduct, products: store.products });
  } catch {
    return NextResponse.json(
      { error: "Error al crear el producto" },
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
      bulkPercentage?: number;
      bulkCategory?: string;
      product?: Partial<Product> & { id: string };
    };

    const store = await getStoreData();

    if (typeof body.bulkPercentage === "number") {
      const factor = 1 + body.bulkPercentage / 100;
      store.products = store.products.map((p) => {
        if (
          body.bulkCategory &&
          body.bulkCategory !== "Todos" &&
          p.category !== body.bulkCategory
        ) {
          return p;
        }
        const nextPrice = Math.max(100, Math.round((p.price * factor) / 50) * 50);
        return { ...p, price: nextPrice };
      });
      await saveStoreData(store);
      return NextResponse.json({ products: store.products });
    }

    if (body.product?.id) {
      const idx = store.products.findIndex((p) => p.id === body.product!.id);
      if (idx === -1) {
        return NextResponse.json(
          { error: "Producto no encontrado" },
          { status: 404 }
        );
      }
      store.products[idx] = {
        ...store.products[idx],
        ...body.product,
        price:
          typeof body.product.price === "number"
            ? Math.max(0, Math.round(body.product.price))
            : store.products[idx].price,
      };
      await saveStoreData(store);
      return NextResponse.json({
        product: store.products[idx],
        products: store.products,
      });
    }

    return NextResponse.json({ error: "Acción no válida" }, { status: 400 });
  } catch {
    return NextResponse.json(
      { error: "Error al actualizar productos" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Falta el ID" }, { status: 400 });
    }
    const store = await getStoreData();
    store.products = store.products.filter((p) => p.id !== id);
    await saveStoreData(store);
    return NextResponse.json({ products: store.products });
  } catch {
    return NextResponse.json(
      { error: "Error al eliminar el producto" },
      { status: 500 }
    );
  }
}
