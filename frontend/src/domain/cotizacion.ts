// Dominio puro — Flujo de armado de cotización (frontend)
// Misma lógica que backend/src/domain/cotizacion.ts adaptada al modelo de frontend:
// el Producto ya llega enriquecido con precioFinal/ofertaAplicada/agotado desde el backend.
// FR-003: consolidación | FR-005: agotado | FR-006: cantidad libre
// FR-007: subtotal y total | §11/FA-06: validaciones

import type { Producto } from '@/types/producto';
import type { LineaCotizacion } from '@/types/cotizacion';
import { lineaDesdProducto } from '@/types/cotizacion';
import { calcularSubtotal } from '@/domain/precio';

/** Máximo de caracteres del comentario del cliente — §11 / FA-06 */
export const LIMITE_COMENTARIO_CLIENTE = 500;

/**
 * FR-003 / FR-005: Agrega un producto disponible a las líneas.
 * - agotado = true → retorna lineas sin cambios.
 * - Si el producto ya existe, consolida incrementando cantidad en 1.
 * - Si es nuevo, añade con cantidad 1.
 * La función no muta el array original.
 */
export function agregarProducto(
  lineas: LineaCotizacion[],
  producto: Producto,
): LineaCotizacion[] {
  if (producto.agotado) return lineas; // FR-005

  const existente = lineas.find((l) => l.productoId === producto.id);
  if (existente) {
    // FR-003: consolidar incrementando cantidad
    return lineas.map((l) =>
      l.productoId === producto.id
        ? { ...l, cantidad: l.cantidad + 1, subtotal: calcularSubtotal(l.cantidad + 1, l.precioFinal) }
        : l,
    );
  }

  return [...lineas, lineaDesdProducto(producto)];
}

/**
 * §11: Actualiza la cantidad de una línea existente.
 * - cantidad <= 0 → retorna lineas sin cambios (§11: cantidad > 0).
 * - FR-006: permite cantidades mayores al stock sin advertencia.
 * - FR-007: recalcula subtotal = cantidad * precioFinal sin redondeo adicional.
 */
export function cambiarCantidad(
  lineas: LineaCotizacion[],
  productoId: number,
  cantidad: number,
): LineaCotizacion[] {
  if (cantidad <= 0) return lineas; // §11
  return lineas.map((l) =>
    l.productoId === productoId
      ? { ...l, cantidad, subtotal: calcularSubtotal(cantidad, l.precioFinal) }
      : l,
  );
}

/** Elimina la línea del producto dado. Retorna array sin la línea. */
export function eliminarLinea(
  lineas: LineaCotizacion[],
  productoId: number,
): LineaCotizacion[] {
  return lineas.filter((l) => l.productoId !== productoId);
}

/**
 * FR-007: Calcula el total de la cotización como suma de subtotales.
 * No aplica redondeo adicional.
 */
export function calcularTotalCotizacion(lineas: LineaCotizacion[]): number {
  return lineas.reduce((acc, l) => acc + l.subtotal, 0);
}

/**
 * §11 / FA-06: Normaliza el comentario del cliente truncando a máximo 500 caracteres.
 */
export function normalizarComentarioCliente(comentario: string): string {
  return comentario.slice(0, LIMITE_COMENTARIO_CLIENTE);
}
