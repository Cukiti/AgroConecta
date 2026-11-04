import { BadRequestException, type PipeTransform } from '@nestjs/common';
import type { z } from '@agroconecta/contracts';

/** Explicit per-route parsing: no implicit DTO/type coercion or privilege fields. */
export class ContractValidationPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: z.ZodType<T>) {}

  transform(value: unknown): T {
    const parsed = this.schema.safeParse(value);
    if (!parsed.success) {
      const fieldErrors: Record<string, string[]> = Object.create(null);
      for (const issue of parsed.error.issues) {
        const field = issue.path.join('.') || '_root';
        // Do not echo invalid inputs or user-controlled unknown key names in errors/logs.
        (fieldErrors[field] ??= []).push('Valor inválido');
      }
      throw new BadRequestException({ code: 'VALIDATION_ERROR', fieldErrors });
    }
    return parsed.data;
  }
}
