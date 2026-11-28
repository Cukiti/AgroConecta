import Link from 'next/link';

const year = new Intl.DateTimeFormat('es-DO', {
  year: 'numeric',
  timeZone: 'America/Santo_Domingo',
});

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-landscape" aria-hidden="true" />
      <div className="footer-inner">
        <div className="footer-intro">
          <Link href="/" className="brand" aria-label="AgroConecta, volver al inicio">AgroConecta</Link>
          <p>Conexiones que nacen del campo.</p>
        </div>
        <nav aria-label="Explorar AgroConecta">
          <Link href="/productos" prefetch={false}>Productos</Link>
          <Link href="/productores" prefetch={false}>Productores</Link>
          <Link href="/registro?rol=productor" prefetch={false}>Vender en AgroConecta</Link>
          <Link href="/registro" prefetch={false}>Crear cuenta</Link>
        </nav>
        <div>
          <p>Hecho en República Dominicana <span aria-hidden="true">🇩🇴</span></p>
          <p>© {year.format(new Date())} AgroConecta</p>
        </div>
      </div>
    </footer>
  );
}
