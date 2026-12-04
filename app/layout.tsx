import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Doña Emiliana · Buenas carnes, para todos los días",
  description:
    "Carnicería artesanal en Yerba Buena, Tucumán. Cortes seleccionados, preparados en el día, combos y envíos a domicilio.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es-AR"
      suppressHydrationWarning
      className={`${cormorant.variable} ${inter.variable} scroll-smooth`}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[#F6F1E8] text-[#171715] font-sans antialiased selection:bg-[#D1B17C]/40 selection:text-[#171715]"
      >
        {children}
      </body>
    </html>
  );
}
