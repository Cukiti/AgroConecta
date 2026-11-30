import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './tokens.css';
import './globals.css';
import './pixel.css';
import './ui.css';
import './navigation.css';
import './catalog.css';
import './app-feedback.css';
import { PixelMotionRoot } from './components/pixel-icon';
import { AppFeedback } from './components/app-feedback';
import { AuthProvider } from './components/auth-provider';
import { SiteHeader } from './components/site-header';
import { SiteFooter } from './components/site-footer';
import { ShoppingProvider } from './components/shopping-access';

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
          <ShoppingProvider>
            <AppFeedback>
              <SiteHeader />
              {children}
            </AppFeedback>
          </ShoppingProvider>
          <SiteFooter />
        </AuthProvider>
      </body>
    </html>
  );
}
