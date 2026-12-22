import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';

// Caratteri liberi (OFL) tenuti nel progetto: la pubblicazione non dipende dai server di Google.
const sans = localFont({ src: './fonts/hanken-grotesk.woff2', weight: '400 700', variable: '--font-sans', display: 'swap' });
// Il disegno più vicino alle lettere del logo.
const serif = localFont({ src: './fonts/italiana.woff2', weight: '400', variable: '--font-serif', display: 'swap', adjustFontFallback: 'Times New Roman' });
// Le cifre di Italiana sono alte metà delle lettere: «540» in un nome non si leggeva.
const digits = localFont({ src: './fonts/hanken-grotesk.woff2', weight: '400 700', variable: '--font-digits', display: 'swap', preload: false, adjustFontFallback: false, declarations: [{ prop: 'unicode-range', value: 'U+0030-0039' }, { prop: 'size-adjust', value: '86%' }] });
const arabic = localFont({ src: './fonts/aref-ruqaa.woff2', weight: '400', variable: '--font-arabic', display: 'swap', preload: false, adjustFontFallback: false });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
  title: {
    default: "OUDÉ Maison D'Oriente",
    template: "%s | OUDÉ Maison D'Oriente"
  },
  description: 'Scopri i profumi arabi di OUDÉ Maison D’Oriente: oud, note dolci e floreali. Acquista online o visita la boutique in Via Farini 26/D a Bologna.',
  openGraph: {
    title: "OUDÉ Maison D'Oriente",
    description: 'Profumi arabi, online e nella nostra boutique a Bologna. Scopri il catalogo e chiedici un consiglio.',
    type: 'website',
    locale: 'it_IT',
    siteName: "OUDÉ Maison D'Oriente",
    images: [{ url: '/og.jpg', width: 1200, height: 630, alt: "OUDÉ Maison D'Oriente, profumi arabi a Bologna" }]
  },
  twitter: { card: 'summary_large_image' },
  icons: '/brand/oude-logo.jpg',
  manifest: '/manifest.json'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className={`${sans.variable} ${serif.variable} ${digits.variable} ${arabic.variable}`}>
      <body>{children}</body>
    </html>
  );
}
