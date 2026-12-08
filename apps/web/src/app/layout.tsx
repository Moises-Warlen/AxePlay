import type { Metadata } from 'next';
import './globals.css';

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
    <html lang="pt-BR" className="dark">
      <body className="bg-[#07050A] text-[#F8F5FF] antialiased selection:bg-[#D4AF37] selection:text-black">
        {children}
      </body>
    </html>
  );
}
