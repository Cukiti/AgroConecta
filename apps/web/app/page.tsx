import { PixelLink } from './components/pixel-controls';
import { BrandTree } from './components/brand-tree';
import { HomeAccountAction } from './components/home-account-action';
import { HomeProducers } from './components/home-producers';
import Image from 'next/image';

export default function Home() {
  return (
    <main id="contenido" tabIndex={-1} className="home-valley">
      <div className="valley-hero">
        <picture className="valley-landscape">
          <source media="(max-width: 760px)" srcSet="/backgrounds/valley-mobile.webp" />
          <Image
            src="/backgrounds/valley-desktop.webp"
            width={1600}
            height={900}
            alt=""
            unoptimized
            loading="eager"
          />
        </picture>
        <div className="home-main">
          <div className="hero-garden">
            <BrandTree />
            <section className="hero hero-copy">
              <span className="hero-tag">
                <span aria-hidden="true">●</span> Productores y clientes, más cerca
              </span>
              <h1>
                El campo tiene mucho
                <br />
                que ofrecer.
                <br />
                <em>Conectemos.</em>
              </h1>
              <p>Publica o pide directo al productor. El retiro se coordina en el pedido.</p>
              <div className="hero-actions">
                <PixelLink icon="catalog" className="button" href="/productos">
                  Ver el mercado
                </PixelLink>
                <PixelLink icon="producers" href="/productores">
                  Explorar productores
                </PixelLink>
                <HomeAccountAction />
              </div>
            </section>
          </div>
        </div>
      </div>
      <div className="home-main valley-content">
        <HomeProducers />
        <div className="home-cards">
          <section className="intro-card">
            <h2>Si cultivas</h2>
            <p>Publica por caja, saco, docena o unidad.</p>
          </section>
          <section className="intro-card">
            <h2>Si compras</h2>
            <p>Entra al mercado, pide y habla en el pedido.</p>
          </section>
        </div>
      </div>
    </main>
  );
}
