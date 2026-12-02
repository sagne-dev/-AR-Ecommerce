import Image from "next/image";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ProductRail } from "@/components/products/ProductRail";
import { CATEGORIES } from "@/features/products/data/mock-products";
import { loadStorefrontFeaturedProducts } from "@/server/services/storefront-catalog.service";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { products } = await loadStorefrontFeaturedProducts();
  const featuredProducts = products.slice(0, 8);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header activePath="/" />

      <main className="flex-1">
        {/* Hero Section (matching homepage.png) */}
        <section className="relative overflow-hidden border-b border-zinc-100 bg-white">
          {/* Subtle architectural watermark text */}
          <div
            aria-hidden="true"
            className="pointer-events-none select-none overflow-hidden whitespace-nowrap pt-4 text-center text-5xl font-light tracking-[0.14em] text-zinc-100 sm:text-7xl lg:text-8xl"
          >
            COMFORT, DURABILITY,
          </div>

          <div className="mx-auto max-w-7xl px-4 pb-12 pt-2 sm:px-6 lg:px-10 lg:pb-16">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
              {/* Left Hero Image */}
              <div className="lg:col-span-6">
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-zinc-100">
                  <Image
                    src="/images/hero-camel-coat.jpg"
                    alt="Model wearing a tailored camel wool overcoat"
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover object-top"
                  />
                </div>
              </div>

              {/* Right Editorial Copy */}
              <div className="flex flex-col items-center text-center lg:col-span-6 lg:px-8">
                <h1 className="max-w-md text-2xl font-light uppercase leading-snug tracking-[0.06em] text-zinc-900 sm:text-3xl lg:text-4xl">
                  Refined Essentials for Modern Living
                </h1>
                <p className="mt-4 max-w-sm text-xs leading-relaxed text-zinc-500 sm:text-sm">
                  Thoughtfully designed clothing made with premium materials.
                  Timeless pieces crafted for everyday comfort.
                </p>
                <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                  <Link
                    href="/products"
                    className="bg-[#18181B] px-8 py-3.5 text-[11px] font-medium uppercase tracking-[0.16em] text-white transition-colors hover:bg-zinc-800"
                  >
                    Shop New Arrivals
                  </Link>
                </div>
              </div>
            </div>

            {/* Bottom Statement Strip */}
            <div className="mt-10 border-t border-zinc-100 pt-6">
              <p className="text-base font-normal uppercase tracking-[0.08em] text-zinc-900 sm:text-xl">
                Comfort, Durability, and Everyday Style.
              </p>
            </div>
          </div>
        </section>

        {/* Product Categories */}
        <section id="collections" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-zinc-500">
                Collections
              </p>
              <h2 className="mt-1.5 text-xl font-medium tracking-tight text-zinc-900 sm:text-2xl">
                Shop by Category
              </h2>
            </div>
            <Link
              href="/products"
              className="text-xs font-medium text-zinc-700 underline underline-offset-4 hover:text-zinc-900"
            >
              View All
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7 lg:gap-4">
            {CATEGORIES.map((category) => (
              <Link
                key={category.slug}
                href={`/products?category=${category.slug}`}
                className="group flex flex-col"
              >
                <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-zinc-100">
                  <Image
                    src={category.image}
                    alt={category.name}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                    className="object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </div>
                <span className="mt-3 text-sm font-medium text-zinc-900 group-hover:text-zinc-600">
                  {category.name}
                </span>
                <span className="mt-0.5 line-clamp-1 text-xs text-zinc-500">
                  {category.description}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Featured Products */}
        <section className="border-t border-zinc-100 bg-zinc-50/60">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-zinc-500">
                  Curated Selection
                </p>
                <h2 className="mt-1.5 text-xl font-medium tracking-tight text-zinc-900 sm:text-2xl">
                  Featured Pieces
                </h2>
              </div>
              <Link
                href="/products"
                className="text-xs font-medium text-zinc-700 underline underline-offset-4 hover:text-zinc-900"
              >
                Explore Catalog
              </Link>
            </div>

            <div className="mt-8">
              <ProductRail
                products={featuredProducts}
                ariaLabel="Curated selection of featured pieces"
              />
            </div>
          </div>
        </section>

        {/* Editorial About Strip */}
        <section id="about" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
          <div className="grid grid-cols-1 gap-8 rounded-2xl border border-zinc-200 bg-white p-8 sm:p-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-zinc-500">
                Design Philosophy
              </p>
              <h2 className="mt-2 text-2xl font-light tracking-tight text-zinc-900 sm:text-3xl">
                Built on natural fibers, clean tailoring, and lasting silhouettes.
              </h2>
            </div>
            <div className="lg:col-span-5">
              <p className="text-sm leading-relaxed text-zinc-600">
                Every garment in our collection is cut from breathable organic
                cotton, European linen, or double-faced virgin wool—designed to
                layer effortlessly across seasons.
              </p>
              <Link
                href="/products"
                className="mt-5 inline-flex items-center text-xs font-medium uppercase tracking-[0.14em] text-zinc-900 underline underline-offset-4 hover:text-zinc-600"
              >
                Browse the Collection
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
