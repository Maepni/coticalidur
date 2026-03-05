// Dominio puro — Flujo de armado de cotización
// FR-003: consolidación | FR-005: agotado | FR-006: cantidad libre
// FR-007: subtotal y total | §11/FA-06: validaciones
// Contrato: todas las funciones son puras (sin efectos secundarios).

import { calcularPrecioFinal, esAgotado, calcularSubtotal } from './precio.js';

/** Máximo de caracteres del comentario del cliente — §11 / FA-06 */
export const LIMITE_COMENTARIO_CLIENTE = 500;

/** Campos mínimos de producto necesarios para armar una línea de cotización */
export interface ProductoParaCotizar {
  id: number;
  codigo: string;
  nombre: string;
  marca: string | null;
  modelo: string | null;
  precio: number;
  oferta: number | null;
  stock: number | null;
}

/** Línea de cotización en construcción (estado del cotizador, pre-persistencia) */
export interface LineaDeCotizacion {
  productoId: number;
  codigo: string;
  nombre: string;
  marca: string | null;
  modelo: string | null;
  precioBase: number;
  oferta: number | null;
  precioFinal: number;
  ofertaAplicada: boolean;
  cantidad: number;
  subtotal: number;
}

/**
 * FR-003 / FR-005: Agrega un producto disponible a las líneas.
 * - stock = 0 | null → agotado, retorna lineas sin cambios.
 * - Si el producto ya existe, consolida incrementando cantidad en 1.
 * - Si es nuevo, añade con cantidad 1.
 * La función no muta el array original.
 */
export function agregarProducto(
  lineas: LineaDeCotizacion[],
  producto: ProductoParaCotizar,
): LineaDeCotizacion[] {
  if (esAgotado(producto.stock)) return lineas; // FR-005

  const { precioFinal, ofertaAplicada } = calcularPrecioFinal(producto.precio, producto.oferta); // FR-004

  const existente = lineas.find((l) => l.productoId === producto.id);
  if (existente) {
    // FR-003: consolidar incrementando cantidad
    return lineas.map((l) =>
      l.productoId === producto.id
        ? { ...l, cantidad: l.cantidad + 1, subtotal: calcularSubtotal(l.cantidad + 1, l.precioFinal) }
        : l,
    );
  }

  const nuevaLinea: LineaDeCotizacion = {
    productoId: producto.id,
    codigo: producto.codigo,
    nombre: producto.nombre,
    marca: producto.marca,
    modelo: producto.modelo,
    precioBase: producto.precio,
    oferta: producto.oferta,
    precioFinal,
    ofertaAplicada,
    cantidad: 1,
    subtotal: calcularSubtotal(1, precioFinal),
  };

  return [...lineas, nuevaLinea];
}

/**
 * §11: Actualiza la cantidad de una línea existente.
 * - cantidad <= 0 → retorna lineas sin cambios (§11: cantidad > 0).
 * - FR-006: permite cantidades mayores al stock sin advertencia.
 * - FR-007: recalcula subtotal = cantidad * precioFinal sin redondeo adicional.
 */
export function cambiarCantidad(
  lineas: LineaDeCotizacion[],
  productoId: number,
  cantidad: number,
): LineaDeCotizacion[] {
  if (cantidad <= 0) return lineas; // §11
  return lineas.map((l) =>
    l.productoId === productoId
      ? { ...l, cantidad, subtotal: calcularSubtotal(cantidad, l.precioFinal) }
      : l,
  );
}

/** Elimina la línea del producto dado. Retorna array sin la línea. */
export function eliminarLinea(
  lineas: LineaDeCotizacion[],
  productoId: number,
): LineaDeCotizacion[] {
  return lineas.filter((l) => l.productoId !== productoId);
}

/**
 * FR-007: Calcula el total de la cotización como suma de subtotales.
 * No aplica redondeo adicional.
 */
export function calcularTotalCotizacion(lineas: LineaDeCotizacion[]): number {
  return lineas.reduce((acc, l) => acc + l.subtotal, 0);
}

/**
 * §11 / FA-06: Normaliza el comentario del cliente truncando a máximo 500 caracteres.
 */
export function normalizarComentarioCliente(comentario: string): string {
  return comentario.slice(0, LIMITE_COMENTARIO_CLIENTE);
}
