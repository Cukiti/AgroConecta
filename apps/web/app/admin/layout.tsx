import type { ReactNode } from 'react';
import { AdminShell } from '../components/admin-shell';
import '../producer.css';
import '../administration.css';
import '../farms.css';

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
