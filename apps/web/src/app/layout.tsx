import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Mascate B2B — lotes de estoque ao vivo',
  description: 'Pregões B2B ao vivo de lotes de estoque, com os melhores preços de mercado.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Archivo+Black&family=Archivo:wght@400;500;600;700;800&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
