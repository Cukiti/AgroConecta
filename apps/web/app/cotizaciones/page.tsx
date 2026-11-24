import { uuidSchema } from '@agroconecta/contracts';
import { WholesaleWorkspace } from '../components/wholesale-workspace';

export default async function WholesalePage({
  searchParams,
}: {
  searchParams: Promise<{ solicitud?: string | string[] }>;
}) {
  const { solicitud } = await searchParams;
  const id = uuidSchema.safeParse(solicitud);
  return <WholesaleWorkspace id={id.success ? id.data : undefined} />;
}
