export function ScreenLead({
  title,
  lead,
  children,
}: {
  title: string;
  lead: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="screen-lead">
      <div className="screen-lead-copy">
        <h1>{title}</h1>
        <p>{lead}</p>
      </div>
      {children ? <div className="screen-lead-action">{children}</div> : null}
    </header>
  );
}
