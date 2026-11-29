import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VirtualFit — E-commerce & AR Virtual Try-On",
  description:
    "Modern e-commerce storefront with real-time browser-based AR Virtual Try-On.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-neutral-900 antialiased">
        {children}
      </body>
    </html>
  );
}
