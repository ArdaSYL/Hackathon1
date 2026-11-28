import type { Metadata } from "next";
import "./globals.css";
import { brand } from "@/lib/config/brand";
import { ToastProvider } from "@/components/ui/Toast";

export const metadata: Metadata = {
  title: brand.name,
  description: brand.tagline,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr">
      <body className="min-h-screen antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
