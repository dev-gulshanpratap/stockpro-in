import type { Metadata, Viewport } from 'next';
import './globals.css';

export const viewport: Viewport = {
  themeColor: '#0a111d',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'StockProphet India | Market Research & Paper Trading',
  description: 'NSE and BSE charts, historical scenarios, screeners and paper trading.',
  manifest: '/manifest.json',
  icons: { icon: '/mark.svg' },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'StockProphet',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className="min-h-screen bg-background text-foreground antialiased"
        style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }}
      >
        <main className="max-w-7xl mx-auto p-3 md:p-6 space-y-2.5 sm:space-y-4">{children}</main>
      </body>
    </html>
  );
}
