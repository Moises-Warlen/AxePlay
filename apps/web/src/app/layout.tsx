import type { Metadata } from 'next';
import { Cinzel, Plus_Jakarta_Sans } from 'next/font/google';
import Script from 'next/script';
import './globals.css';

const cinzel = Cinzel({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800', '900'],
  variable: '--font-display',
  display: 'swap',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'MYSTRA — Rede Social Espiritual, Mística, Esotérica e Ocultista',
  description:
    'Conectando almas, templos, saberes e tradições. Vídeos curtos, MYSTRA LIVE, Comunidades, Eventos, Oráculos e Marketplace.',
  icons: {
    icon: '/icon.png',
    apple: '/icon.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" className={`dark ${cinzel.variable} ${plusJakarta.variable}`}>
      <body className="bg-[#06040A] text-[#F6F1FF] font-sans antialiased selection:bg-[#D4AF37] selection:text-black">
        <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" />
        {children}
      </body>
    </html>
  );
}
