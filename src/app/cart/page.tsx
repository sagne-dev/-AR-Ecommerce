import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CartPageClient } from "@/features/cart/components/CartPageClient";

export default function CartPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header activePath="/cart" />
      <main className="flex-1">
        <CartPageClient />
      </main>
      <Footer />
    </div>
  );
}
