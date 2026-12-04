export type CategoryName =
  | "Vacunos"
  | "Aves"
  | "Cerdo"
  | "Preparados"
  | "Embutidos y achuras"
  | "Combos";

export interface Product {
  id: string;
  name: string;
  category: CategoryName;
  price: number;
  image: string;
  tag: string;
  description: string;
  uses: string[];
  detail: string;
  tip: string;
  defaultWeight: number;
  unit?: "kg" | "pack" | "combo";
  combo?: boolean;
  inStock: boolean;
  featured: boolean;
}

export interface ServicePillar {
  title: string;
  subtitle: string;
}

export interface OccasionItem {
  id: string;
  eyebrow: string;
  title: string;
  cta: string;
  image: string;
  targetCategory: string;
  targetOccasion: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface SiteContent {
  brandName: string;
  logoUrl: string;
  announcementLeft: string;
  announcementRight: string;
  heroEyebrow: string;
  heroTitleLine1: string;
  heroTitleLine2: string;
  heroTitleAccent: string;
  heroDescription: string;
  heroCta: string;
  heroCaption: string;
  heroPhotoLabel: string;
  heroPhotoQuote: string;
  servicePillars: ServicePillar[];
  catalogEyebrow: string;
  catalogTitle: string;
  catalogSubtitle: string;
  catalogNote: string;
  inspirationEyebrow: string;
  inspirationTitle: string;
  occasions: OccasionItem[];
  clubEyebrow: string;
  clubTitle: string;
  clubTitleAccent: string;
  clubDescription: string;
  clubDisclaimer: string;
  storyEyebrow: string;
  storyTitle: string;
  storyTitleAccent: string;
  storyParagraph1: string;
  storyParagraph2: string;
  storySignoff: string;
  howEyebrow: string;
  howTitle: string;
  faqEyebrow: string;
  faqTitle: string;
  faqs: FaqItem[];
  footerTagline: string;
  footerLocationTitle: string;
  footerLocationText: string;
  whatsappNumber: string;
  storeLat?: number;
  storeLng?: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  qty: number;
  unit: string;
  unitPrice: number;
}

export interface OrderTracking {
  active: boolean;
  lat?: number;
  lng?: number;
  destLat?: number;
  destLng?: number;
  etaMinutes?: number;
  updatedAt?: string;
}

export interface DriverMessage {
  id: string;
  text: string;
  type: "info" | "problema";
  createdAt: string;
}

export interface Order {
  id: string;
  createdAt: string;
  customerName: string;
  customerPhone: string;
  deliveryMode: "retiro" | "envio";
  address?: string;
  notes?: string;
  items: OrderItem[];
  total: number;
  status: "pendiente" | "preparando" | "en_camino" | "entregado";
  driverToken?: string;
  tracking?: OrderTracking;
  driverMessages?: DriverMessage[];
}

export interface StoreData {
  content: SiteContent;
  products: Product[];
  orders: Order[];
}
