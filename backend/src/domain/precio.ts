// Regla de precio final — FR-004
// Contrato: calcularPrecioFinal es determinista y no tiene efectos secundarios.

export interface ResultadoPrecioFinal {
  precioFinal: number;
  ofertaAplicada: boolean;
}

/**
 * Calcula el precio final de un producto según la regla FR-004:
 * - Si oferta > 0 Y oferta < precio → precio_final = oferta, ofertaAplicada = true
 * - En cualquier otro caso → precio_final = precio, ofertaAplicada = false
 */
export function calcularPrecioFinal(
  precio: number,
  oferta: number | null,
): ResultadoPrecioFinal {
  const ofertaValida = oferta !== null && oferta > 0 && oferta < precio;
  return ofertaValida
    ? { precioFinal: oferta as number, ofertaAplicada: true }
    : { precioFinal: precio, ofertaAplicada: false };
}

/**
 * Determina si un producto está agotado según la regla FR-005 / Ambigüedad resuelta §16:
 * - stock = 0 → agotado
 * - stock = null → se interpreta como 0 → agotado
 */
export function esAgotado(stock: number | null): boolean {
  return stock === null || stock === 0;
}

/** FR-007: subtotal = cantidad * precioFinal (sin redondeo adicional) */
export function calcularSubtotal(cantidad: number, precioFinal: number): number {
  return cantidad * precioFinal;
}

/** FR-007: total = suma de subtotales (sin redondeo adicional) */
export function calcularTotal(subtotales: number[]): number {
  return subtotales.reduce((acc, s) => acc + s, 0);
}
