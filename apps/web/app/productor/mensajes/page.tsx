import { InboxWorkspace } from '../../components/inbox-workspace';

export const metadata = {
  title: 'Mensajes · AgroConecta',
  robots: { index: false, follow: false },
};

export default function ProducerMessagesPage() {
  return <InboxWorkspace role="producer" />;
}
