import { PixelLink } from './components/pixel-controls';
import { ConnectionCheck } from './components/connection-check';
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
                Un espacio para acercar a quienes cultivan con quienes buscan productos agrícolas.
                Empieza explorando productores y sus catálogos.
              </p>
              <div className="hero-actions">
                <PixelLink icon="producers" className="button" href="/productores">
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
            <span className="card-number">01 / PRODUCTORES</span>
            <h2>Haz crecer tus conexiones</h2>
            <p>
              Crea una cuenta para tu finca o negocio. Tu perfil pasará por una revisión antes de
              mostrarse públicamente.
            </p>
          </section>
          <section className="intro-card">
            <span className="card-number">02 / CLIENTES</span>
            <h2>Acércate al origen</h2>
            <p>
              Conoce a los productores y consulta sus productos sin necesidad de crear una cuenta.
            </p>
          </section>
        </div>
        <ConnectionCheck />
      </div>
    </main>
  );
}
