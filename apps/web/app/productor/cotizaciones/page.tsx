import { uuidSchema } from '@agroconecta/contracts';
import { WholesaleWorkspace } from '../../components/wholesale-workspace';

export default async function ProducerQuotesPage({ searchParams }: {
  searchParams: Promise<{ solicitud?: string | string[] }>;
}) {
  const id = uuidSchema.safeParse((await searchParams).solicitud);
  return <WholesaleWorkspace id={id.data} producerOnly />;
}
