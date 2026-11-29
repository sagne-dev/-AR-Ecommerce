import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-zinc-200 bg-zinc-50 text-zinc-700">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="space-y-3">
            <p className="font-[family-name:var(--font-serif)] text-lg tracking-[0.18em] text-zinc-900">
              VIRTUALFIT
            </p>
            <p className="max-w-xs text-xs leading-relaxed text-zinc-500">
              Thoughtfully designed clothing made with premium materials.
              Timeless pieces crafted for everyday comfort.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900">
              Shop
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs text-zinc-600">
              <li>
                <Link href="/products" className="hover:text-zinc-900">
                  All Products
                </Link>
              </li>
              <li>
                <Link href="/products?category=jackets" className="hover:text-zinc-900">
                  Jackets
                </Link>
              </li>
              <li>
                <Link href="/products?category=blazers" className="hover:text-zinc-900">
                  Blazers
                </Link>
              </li>
              <li>
                <Link href="/products?category=overcoats" className="hover:text-zinc-900">
                  Overcoats
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900">
              Client Care
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs text-zinc-600">
              <li>
                <Link href="/products" className="hover:text-zinc-900">
                  7-Day Return &amp; Exchange
                </Link>
              </li>
              <li>
                <Link href="/products" className="hover:text-zinc-900">
                  Shipping &amp; Delivery
                </Link>
              </li>
              <li>
                <Link href="/#about" className="hover:text-zinc-900">
                  Materials &amp; Care
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900">
              Studio
            </h3>
            <p className="mt-4 text-xs leading-relaxed text-zinc-500">
              Comfort, durability, and everyday style. Designed for modern
              wardrobes.
            </p>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-zinc-200 pt-6 text-xs text-zinc-500 sm:flex-row sm:items-center">
          <p>&copy; {new Date().getFullYear()} VirtualFit. All rights reserved.</p>
          <p>Storefront Preview</p>
        </div>
      </div>
    </footer>
  );
}
