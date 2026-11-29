import type { ReactNode } from 'react';
import { AdministrationWorkspace } from '../../components/administration-workspace';

export default function ProducersLayout({ children }: { children: ReactNode }) {
  return <><AdministrationWorkspace initialTab="producers" />{children}</>;
}
