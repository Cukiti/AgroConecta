import type { ComponentProps, ReactElement } from 'react';

type StepControl = Pick<ComponentProps<'button'>, 'disabled' | 'onClick' | 'aria-label'>;

export function QuantityStepper({
  decrease,
  increase,
  children,
}: {
  decrease: StepControl;
  increase: StepControl;
  children: ReactElement<ComponentProps<'input'>, 'input'>;
}) {
  return (
    <div className="quantity-step">
      <button type="button" className="btn btn-secondary" aria-label="Restar" {...decrease}>−</button>
      {children}
      <button type="button" className="btn btn-secondary" aria-label="Sumar" {...increase}>+</button>
    </div>
  );
}
