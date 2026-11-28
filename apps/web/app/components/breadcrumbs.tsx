import Link from 'next/link';

export function Breadcrumbs({ items, current }: {
  items: { href?: string; label: string }[];
  current?: string;
}) {
  return (
    <nav className="breadcrumb" aria-label="Ruta de navegación">
      <ol>
        {[{ href: '/', label: 'Inicio' }, ...items].map(({ href, label }) => (
          <li key={href ?? label}>{href ? <Link href={href} prefetch={false}>{label}</Link> : label}</li>
        ))}
        {current && <li aria-current="page">{current}</li>}
      </ol>
    </nav>
  );
}
