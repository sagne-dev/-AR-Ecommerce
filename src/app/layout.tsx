import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import { CartProvider } from "@/features/cart/context/CartContext";
import { FloatingCartWidget } from "@/features/cart/components/FloatingCartWidget";
import { FavoritesProvider } from "@/features/favorites/context/FavoritesContext";
import { FloatingTryOnWidget } from "@/features/virtual-try-on/components/FloatingTryOnWidget";
import { VirtualTryOnProvider } from "@/features/virtual-try-on/context/VirtualTryOnContext";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: "VIRTUALFIT — Refined Essentials for Modern Living",
  description:
    "Thoughtfully designed clothing made with premium materials. Timeless pieces crafted for everyday comfort.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${plusJakarta.variable} ${cormorant.variable}`}
    >
      <body className="min-h-screen bg-white text-zinc-900 antialiased selection:bg-zinc-900 selection:text-white">
        <FavoritesProvider>
          <CartProvider>
            <VirtualTryOnProvider>
              {children}
              <FloatingCartWidget />
              <FloatingTryOnWidget />
            </VirtualTryOnProvider>
          </CartProvider>
        </FavoritesProvider>
      </body>
    </html>
  );
}
