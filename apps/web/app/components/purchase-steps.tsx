const steps = [
  { id: 'cart', label: 'Carrito' },
  { id: 'delivery', label: 'Entrega' },
  { id: 'confirm', label: 'Confirmar' },
] as const;

export function PurchaseSteps({ current }: { current: (typeof steps)[number]['id'] }) {
  const index = steps.findIndex((step) => step.id === current);
  return (
    <nav className="purchase-progress" aria-label="Pasos de compra">
      <ol>
        {steps.map(({ id, label }, position) => (
          <li key={id} aria-current={id === current ? 'step' : undefined} data-complete={position < index || undefined}>
            <span className="purchase-step-index" aria-hidden="true">{position + 1}</span>{label}
          </li>
        ))}
      </ol>
    </nav>
  );
}
