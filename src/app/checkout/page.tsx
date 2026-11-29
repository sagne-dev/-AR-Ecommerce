import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CheckoutPageClient } from "@/features/checkout/components/CheckoutPageClient";

export default function CheckoutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header activePath="/checkout" />
      <main className="flex-1">
        <CheckoutPageClient />
      </main>
      <Footer />
    </div>
  );
}
