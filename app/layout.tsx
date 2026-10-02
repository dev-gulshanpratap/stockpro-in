import type { Metadata } from "next";
import "./globals.css";
import { Disclaimer } from "@/components/Disclaimer";

export const metadata: Metadata = {
  title: "StockProphet India | AI-Powered Indian Market Analysis",
  description: "Real-time NSE/BSE stock analysis with AI predictions",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-background text-foreground antialiased" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }}>
        <Disclaimer />
        <main className="max-w-7xl mx-auto p-4 md:p-6 space-y-6">
          {children}
        </main>
      </body>
    </html>
  );
}
