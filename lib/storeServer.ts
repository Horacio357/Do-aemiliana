import { promises as fs } from "fs";
import path from "path";
import { DEFAULT_STORE } from "./defaultStore";
import { StoreData } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");

export async function getStoreData(): Promise<StoreData> {
  try {
    const raw = await fs.readFile(STORE_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    return {
      content: { ...DEFAULT_STORE.content, ...(parsed.content || {}) },
      products: Array.isArray(parsed.products)
        ? parsed.products
        : DEFAULT_STORE.products,
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
    };
  } catch {
    await saveStoreData(DEFAULT_STORE);
    return DEFAULT_STORE;
  }
}

export async function saveStoreData(data: StoreData): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(STORE_PATH, JSON.stringify(data, null, 2), "utf-8");
}
