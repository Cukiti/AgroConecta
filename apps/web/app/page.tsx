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
              <p>
                Los productores publican por caja, saco, docena o unidad. Los clientes piden
                cantidades enteras y coordinan el retiro dentro del pedido.
              </p>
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
            <p>
              Crea una cuenta de productor y pulsa Publicar producto. Si la cuenta sigue pendiente,
              la mercancía queda en privado hasta que la aprueben.
            </p>
          </section>
          <section className="intro-card">
            <h2>Si compras</h2>
            <p>
              Entra al mercado sin cuenta. Pide cantidades enteras, confirma un pago simulado y
              habla con el productor dentro del pedido.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
