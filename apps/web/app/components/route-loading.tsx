import { WakeNotice } from './app-feedback';
import { Skeleton } from './ui';

type ScreenKind = 'catalog' | 'detail' | 'list' | 'form';

export function ScreenSkeleton({ label, kind, wake = false, title }: {
  label: string;
  kind: ScreenKind;
  wake?: boolean;
  title?: string;
}) {
  const blocks = {
    catalog: ['15rem', '15rem', '15rem', '15rem'],
    detail: ['clamp(14rem, 40vw, 28rem)', '13rem'],
    list: ['4rem', '5rem', '5rem'],
    form: ['3rem', '3.5rem', '3.5rem'],
  }[kind];
  return (
    <section className="screen-skeleton" data-kind={kind}>
      {title && <h1>{title}</h1>}
      <span className="visually-hidden" role="status">{label}</span>
      {wake && <WakeNotice />}
      <div className="route-skeleton-grid" aria-hidden="true">
        {blocks.map((height, index) => <Skeleton key={index} height={height} />)}
      </div>
    </section>
  );
}

export function RouteLoading({ label, kind, title }: { label: string; kind: ScreenKind; title?: string }) {
  return (
    <main className="account-main route-skeleton" id="contenido" tabIndex={-1}>
      <ScreenSkeleton label={label} kind={kind} title={title} wake />
    </main>
  );
}
