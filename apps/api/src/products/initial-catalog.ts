import type { PrismaService } from '../prisma.service';
export const initialCategories = [
  { code: 'frutas', label: 'Frutas' },
  { code: 'vegetales', label: 'Vegetales' },
  { code: 'granos', label: 'Granos' },
  { code: 'tuberculos', label: 'Tubérculos' },
] as const;
export const initialUnits = [
  { code: 'libra', label: 'Libra', kind: 'weight', quantityScale: 3 },
  { code: 'quintal', label: 'Quintal', kind: 'weight', quantityScale: 3 },
  { code: 'docena', label: 'Docena', kind: 'count', quantityScale: 0 },
  { code: 'saco', label: 'Saco', kind: 'count', quantityScale: 0 },
  { code: 'unidad', label: 'Unidad', kind: 'count', quantityScale: 0 },
  { code: 'caja', label: 'Caja', kind: 'count', quantityScale: 0 },
] as const;
/** Add agreed options, preserving existing labels/active flags and rejecting incompatible units. */
export async function syncInitialCatalog(db: PrismaService) {
  return db.$transaction(async (tx) => {
    for (const unit of initialUnits) {
      const row = await tx.unit.findUnique({ where: { code: unit.code } });
      if (row && (row.kind !== unit.kind || row.quantityScale !== unit.quantityScale))
        throw new Error('Catálogo existente incompatible; revisar antes de cambiar unidades');
    }
    const categories = await tx.category.createMany({
      data: [...initialCategories],
      skipDuplicates: true,
    });
    const units = await tx.unit.createMany({ data: [...initialUnits], skipDuplicates: true });
    return { categoriesAdded: categories.count, unitsAdded: units.count };
  });
}
