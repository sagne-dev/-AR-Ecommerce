import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

export default function ProductDetailLoading() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header activePath="/products" />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="aspect-[3/4] animate-pulse rounded-2xl bg-zinc-100 lg:col-span-7" />
          <div className="space-y-4 lg:col-span-5">
            <div className="h-4 w-24 animate-pulse rounded bg-zinc-100" />
            <div className="h-8 w-3/4 animate-pulse rounded bg-zinc-100" />
            <div className="h-6 w-32 animate-pulse rounded bg-zinc-100" />
            <div className="mt-6 h-24 w-full animate-pulse rounded bg-zinc-100" />
            <div className="mt-6 h-12 w-full animate-pulse rounded-full bg-zinc-100" />
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
