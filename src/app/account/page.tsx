import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { AccountPageClient } from "@/features/auth/components/AccountPageClient";

export default function AccountPage() {
  return <div className="flex min-h-screen flex-col"><Header /><main className="flex-1"><AccountPageClient /></main><Footer /></div>;
}
