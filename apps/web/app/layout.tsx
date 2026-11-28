import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './tokens.css';
import './globals.css';
import './pixel.css';
import './valley.css';
import './ui.css';
import './navigation.css';
import './catalog.css';
import './product-detail.css';
import { PixelMotionRoot } from './components/pixel-icon';
import { AuthProvider } from './components/auth-provider';
import { SiteHeader } from './components/site-header';
import { SiteFooter } from './components/site-footer';

const jakarta = localFont({
  src: './fonts/plus-jakarta-sans-latin-wght-normal.woff2',
  variable: '--font-interface',
  weight: '200 800',
  display: 'swap',
});

const instrument = localFont({
  src: './fonts/instrument-serif-latin-400-italic.woff2',
  variable: '--font-accent',
  style: 'italic',
  weight: '400',
  display: 'swap',
  preload: false,
});

export const metadata: Metadata = {
  title: 'AgroConecta · Productores y clientes',
  description: 'Conecta con la comunidad agrícola. Crea tu cuenta como productor o cliente.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-DO">
      <body className={`${jakarta.variable} ${instrument.variable}`}>
        <PixelMotionRoot />
        <a href="#contenido" className="skip-link" tabIndex={0}>
          Saltar al contenido
        </a>
        <AuthProvider>
          <SiteHeader />
          {children}
        </AuthProvider>
        <SiteFooter />
      </body>
    </html>
  );
}
