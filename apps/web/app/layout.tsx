import type { Metadata } from 'next';
import './globals.css';
import './pixel.css';
import './valley.css';
import { PixelMotionRoot } from './components/pixel-icon';
import { AuthProvider } from './components/auth-provider';
import { SiteHeader } from './components/site-header';

export const metadata: Metadata = {
  title: 'AgroConecta · Productores y clientes',
  description: 'Conecta con la comunidad agrícola. Crea tu cuenta como productor o cliente.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-DO">
      <body>
        <PixelMotionRoot />
        <a href="#contenido" className="skip-link" tabIndex={0}>
          Saltar al contenido
        </a>
        <AuthProvider>
          <SiteHeader />
          {children}
        </AuthProvider>
        <footer className="site-footer">
          AgroConecta <span>Conexiones que nacen del campo.</span>
        </footer>
      </body>
    </html>
  );
}
