import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { FavoritesPageClient } from "@/features/favorites/components/FavoritesPageClient";

export default function FavoritesPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header activePath="/favorites" />
      <main className="flex-1">
        <FavoritesPageClient />
      </main>
      <Footer />
    </div>
  );
}
