// Esquemas de validación Zod para el módulo de cotizaciones
// Ref: spec funcional §11 — Reglas de validación

import { z } from 'zod';

export const createCotizacionItemSchema = z.object({
  productoId: z.number().int().positive(),
  cantidad: z.number().positive({ message: 'La cantidad debe ser mayor que 0' }),
});

export const createCotizacionSchema = z.object({
  comentarioCliente: z
    .string()
    .max(500, { message: 'El comentario no puede superar los 500 caracteres' })
    .optional(),
  items: z
    .array(createCotizacionItemSchema)
    .min(1, { message: 'La cotización debe tener al menos un producto' }),
});

export type CreateCotizacionBody = z.infer<typeof createCotizacionSchema>;
