import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CheckoutSuccessClient } from "@/features/checkout/components/CheckoutSuccessClient";

interface CheckoutSuccessPageProps {
  searchParams: Promise<{ tx_ref?: string; trx_ref?: string }>;
}

export default async function CheckoutSuccessPage({
  searchParams,
}: CheckoutSuccessPageProps) {
  const params = await searchParams;
  const txRef = params.tx_ref ?? params.trx_ref ?? null;

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header activePath="/checkout" />
      <main className="flex-1">
        <CheckoutSuccessClient txRef={txRef} />
      </main>
      <Footer />
    </div>
  );
}
