'use client';

import { producerSummarySchema, z } from '@agroconecta/contracts';
import { PixelButton, PixelLink } from './pixel-controls';
import { ProducerCard } from './producer-card';
import { useRemote } from './workspace-access';

const limit = 4;
const producersSchema = z.object({ data: z.array(producerSummarySchema).max(limit) });

export function HomeProducers() {
  const { data, error, reload } = useRemote(`/producers?page=1&pageSize=${limit}`, producersSchema);
  const pending = !data && !error;

  return (
    <section className="home-producers" aria-labelledby="home-producers-title">
      <p className="eyebrow">Del campo a tu mesa</p>
      <h2 id="home-producers-title">Conoce a quienes cultivan</h2>
      <p>Descubre fincas y negocios agrícolas y visita sus catálogos.</p>
      {pending && (
        <p className="notice home-producers-loading" role="status">
          Cargando productores…
        </p>
      )}
      {error && (
        <div className="notice">
          <p role="alert">No pudimos cargar los productores.</p>
          <PixelButton icon="refresh" className="secondary" type="button" onClick={reload}>
            Reintentar
          </PixelButton>
        </div>
      )}
      {data &&
        (data.data.length > 0 ? (
          <div className="catalog-grid home-producer-grid">
            {data.data.map((producer) => (
              <ProducerCard key={producer.id} producer={producer} heading="h3" />
            ))}
          </div>
        ) : (
          <p className="notice" role="status">
            Aún no hay fincas públicas. Aparecen aquí cuando un administrador aprueba al productor.
          </p>
        ))}
      <PixelLink icon="producers" className="secondary" href="/productores">
        Ver todos los productores
      </PixelLink>
    </section>
  );
}
