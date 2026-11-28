'use client';

import { useState } from 'react';
import { PixelButton } from '../../components/pixel-controls';
import { QuantityStepper } from '../../components/quantity-stepper';
import { Card, EmptyState, Modal, Skeleton, StatusChip, Toast } from '../../components/ui';

export function Gallery() {
  const [panel, setPanel] = useState<'modal' | 'drawer' | null>(null);
  const [quantity, setQuantity] = useState('1');
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'danger' | 'info' }>();
  return (
    <main id="contenido" tabIndex={-1} className="account-main ui-gallery">
      <h1>Componentes de AgroConecta</h1>
      <Card>
        <h2>Botones y cantidades</h2>
        <div className="workspace-actions">
          <PixelButton icon="save" onClick={() => setToast({ message: 'Cambios guardados.', tone: 'success' })}>Guardar</PixelButton>
          <PixelButton icon="add-product" variant="accent" size="lg" onClick={() => setToast({ message: 'Producto agregado al carrito.', tone: 'info' })}>
            Agregar al carrito
          </PixelButton>
          <PixelButton icon="catalog" variant="secondary" onClick={() => setPanel('drawer')}>Ver opciones</PixelButton>
          <PixelButton icon="refresh" variant="ghost" size="sm" onClick={() => setToast({ message: 'No se pudo actualizar. Inténtalo de nuevo.', tone: 'danger' })}>Actualizar</PixelButton>
          <PixelButton icon="remove-product" variant="danger-outline" onClick={() => setPanel('modal')}>Dar de baja</PixelButton>
          <PixelButton icon="save" disabled>Sin cambios</PixelButton>
          <PixelButton icon="save" pixelState="pending" disabled>Guardando producto</PixelButton>
        </div>
        <div className="field">
          <label htmlFor="demo-quantity">Cantidad en unidades</label>
          <QuantityStepper
            decrease={{ disabled: Number(quantity) <= 1, onClick: () => setQuantity(String(Math.max(1, (Number(quantity) || 1) - 1))) }}
            increase={{ onClick: () => setQuantity(String((Number(quantity) || 0) + 1)) }}
          >
            <input id="demo-quantity" inputMode="numeric" value={quantity} onChange={(event) => setQuantity(event.target.value)} />
          </QuantityStepper>
        </div>
        <Toast message={toast?.message ?? ''} tone={toast?.tone ?? 'info'} />
      </Card>
      <Card interactive>
        <h2>Estados</h2>
        <div className="workspace-actions">
          <StatusChip tone="success">Disponible</StatusChip>
          <StatusChip tone="warning">Pocas unidades</StatusChip>
          <StatusChip tone="danger">Agotado</StatusChip>
          <StatusChip tone="warning">Pendiente</StatusChip>
          <StatusChip tone="info">Confirmado</StatusChip>
          <StatusChip tone="info">En preparación</StatusChip>
          <StatusChip tone="info">Listo para retiro</StatusChip>
          <StatusChip tone="success">Entregado</StatusChip>
          <StatusChip tone="danger">Cancelado</StatusChip>
          <StatusChip tone="success">Público</StatusChip>
          <StatusChip>Privado</StatusChip>
          <StatusChip tone="warning">Oculto</StatusChip>
          <StatusChip tone="success">Aprobado</StatusChip>
          <StatusChip tone="danger">Suspendido</StatusChip>
        </div>
      </Card>
      <Card selected>
        <EmptyState title="Tu selección está vacía">
          <p>Explora el mercado para encontrar productos de las fincas.</p>
        </EmptyState>
      </Card>
      <Card aria-label="Cargando productos" aria-busy="true" className="ui-gallery">
        <Skeleton width="60%" height="1.6rem" />
        <Skeleton />
        <Skeleton width="75%" />
      </Card>
      <Modal title="Dar de baja el producto" open={panel === 'modal'} onDismiss={() => setPanel(null)}>
        <p>El producto sale del mercado y su registro se conserva.</p>
        <PixelButton icon="remove-product" variant="danger" onClick={() => {
          setPanel(null);
          setToast({ message: 'Producto de ejemplo dado de baja.', tone: 'success' });
        }}>Dar de baja el ejemplo</PixelButton>
      </Modal>
      <Modal title="Opciones" open={panel === 'drawer'} onDismiss={() => setPanel(null)} placement="end">
        <div className="field">
          <label htmlFor="demo-option">Producto</label>
          <input id="demo-option" defaultValue="Plátano" />
        </div>
        <PixelButton icon="save" onClick={() => setPanel(null)}>Aplicar</PixelButton>
      </Modal>
    </main>
  );
}
