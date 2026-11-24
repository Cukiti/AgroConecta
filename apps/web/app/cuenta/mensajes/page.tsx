import { InboxWorkspace } from '../../components/inbox-workspace';

export const metadata = {
  title: 'Mensajes · AgroConecta',
  robots: { index: false, follow: false },
};

export default function CustomerMessagesPage() {
  return <InboxWorkspace role="client" />;
}
