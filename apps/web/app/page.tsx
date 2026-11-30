import { PixelButton, PixelLink } from './components/pixel-controls';
import { BrandTree } from './components/brand-tree';
import { HomeAccountAction, HomeSellAction } from './components/home-account-action';
import { HomeMarket } from './components/home-market';
import { dominicanProvinces } from '@agroconecta/contracts';
import Image from 'next/image';
import './valley.css';

export default function Home() {
  return (
    <main id="contenido" tabIndex={-1} className="home-valley">
      <div className="valley-hero">
        <picture className="valley-landscape">
          <source media="(max-width: 480px)" srcSet="/backgrounds/compact/valley-mobile.webp" />
          <source media="(max-width: 760px)" srcSet="/backgrounds/valley-mobile.webp" />
          <Image
            src="/backgrounds/valley-desktop.webp"
            width={1600}
            height={900}
            alt=""
            unoptimized
            loading="eager"
            fetchPriority="high"
          />
        </picture>
        <div className="home-main">
          <div className="hero-garden">
            <BrandTree />
            <section className="hero hero-copy">
              <h1>
                El campo tiene mucho que ofrecer.{' '}
                <em>Conectemos.</em>
              </h1>
              <p>Compra directo a productores dominicanos y coordina la entrega o el retiro en finca.</p>
              <form action="/productos" method="get" className="home-search" aria-label="Buscar en el mercado">
                <div className="field">
                  <label htmlFor="home-query">¿Qué buscas hoy?</label>
                  <input id="home-query" name="q" type="search" placeholder="Plátano, aguacate, habichuelas…" maxLength={120} />
                </div>
                <div className="field">
                  <label htmlFor="home-province">Provincia</label>
                  <select id="home-province" name="location" defaultValue="">
                    <option value="">Todas</option>
                    {dominicanProvinces.map((province) => <option key={province} value={province}>{province}</option>)}
                  </select>
                </div>
                <PixelButton type="submit" icon="view" variant="secondary">Buscar</PixelButton>
              </form>
              <div className="hero-actions">
                <PixelLink icon="catalog" variant="primary" href="/productos">
                  Ver el mercado
                </PixelLink>
                <HomeSellAction />
                <HomeAccountAction />
              </div>
            </section>
          </div>
        </div>
      </div>
      <div className="home-main valley-content">
        <HomeMarket />
        <HomeSellAction callout />
      </div>
    </main>
  );
}
