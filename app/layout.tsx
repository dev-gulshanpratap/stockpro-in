import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
const font = localFont({
  src: '../node_modules/next/dist/next-devtools/server/font/geist-latin.woff2',
  display: 'swap',
  weight: '100 900',
});
export const viewport: Viewport = {
  themeColor: '#0a0c13',
  width: 'device-width',
  viewportFit: 'cover',
  initialScale: 1,
};
export const metadata: Metadata = {
  title: 'StockProphet India | Market Research & Paper Trading',
  description: 'NSE and BSE charts, historical scenarios, screeners and paper trading.',
  manifest: '/manifest.json',
  icons: { icon: '/mark.svg', apple: '/stock-180.png' },
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'StockProphet' },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={font.className + ' min-h-screen antialiased'}>
        <main>{children}</main>
      </body>
    </html>
  );
}
