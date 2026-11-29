import { getPublicEnv } from "@/lib/env";

export default function HomePage() {
  const publicEnv = getPublicEnv();

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-6 py-16">
      <p className="text-xs font-medium uppercase tracking-widest text-neutral-500">
        VirtualFit
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-neutral-900">
        Development Environment Ready
      </h1>
      <p className="mt-4 text-sm leading-relaxed text-neutral-600">
        Next.js App Router, TypeScript strict mode, Tailwind CSS, Prisma, Zod,
        Vitest, Playwright, Three.js, React Three Fiber, Drei, and MediaPipe
        Tasks Vision are configured.
      </p>
      <p className="mt-4 text-xs text-neutral-500">
        App URL: {publicEnv.NEXT_PUBLIC_APP_URL}
      </p>
    </main>
  );
}
