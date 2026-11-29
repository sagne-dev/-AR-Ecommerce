import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { VirtualFittingRoom } from "@/features/ar-try-on/components/VirtualFittingRoom";

interface TryOnPageProps {
  searchParams: Promise<{
    product?: string;
  }>;
}

export default async function TryOnPage({ searchParams }: TryOnPageProps) {
  const params = await searchParams;

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header activePath="/try-on" />
      <main className="flex-1">
        <VirtualFittingRoom initialProductSlug={params.product} />
      </main>
      <Footer />
    </div>
  );
}
