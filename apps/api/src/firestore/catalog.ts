import type { MarketplaceStore } from './marketplace-store';
import type { Category, Unit } from './models';
import { initialCategories, initialUnits } from '../products/initial-catalog';
export function syncFireCatalog(store: MarketplaceStore) {
  return store.run(async (tx) => {
    let categoriesAdded = 0,
      unitsAdded = 0;
    for (const item of initialUnits) {
      const old = await tx.get<Unit>('units', item.code);
      if (old && (old.kind !== item.kind || old.quantityScale !== item.quantityScale))
        throw new Error('Catálogo incompatible');
    }
    for (const item of initialCategories)
      if (!(await tx.get<Category>('categories', item.code))) {
        tx.put<Category>('categories', { ...item, id: item.code, active: true });
        categoriesAdded++;
      }
    for (const item of initialUnits)
      if (!(await tx.get<Unit>('units', item.code))) {
        tx.put<Unit>('units', { ...item, id: item.code, active: true });
        unitsAdded++;
      }
    return { categoriesAdded, unitsAdded };
  });
}
