import type { ReactNode } from 'react';
import { ProducerShell } from '../components/producer-shell';
import '../producer.css';
import '../customer.css';
import '../purchase.css';

export default function ProducerLayout({ children }: { children: ReactNode }) {
  return <ProducerShell>{children}</ProducerShell>;
}
