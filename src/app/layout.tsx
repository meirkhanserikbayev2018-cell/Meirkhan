import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/header";
import { CartProvider } from "@/components/cart/cart-provider";

const inter = Inter({ subsets: ["latin", "cyrillic"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: { default: "СтройМаркет — маркетплейс строительных материалов", template: "%s · СтройМаркет" },
  description: "Цемент, арматура, пиломатериалы, отделка от поставщиков Казахстана. Оптовые цены, расчёт веса и доставки.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body className={`${inter.variable} font-sans antialiased`}>
        <CartProvider>
          <Header />
          <main className="mx-auto min-h-[calc(100vh-8rem)] max-w-7xl px-4 py-6">{children}</main>
          <footer className="border-t border-border bg-white py-6 text-center text-xs text-muted-foreground">
            СтройМаркет · MVP маркетплейса строительных материалов
          </footer>
        </CartProvider>
      </body>
    </html>
  );
}
