// Regla de precio final en frontend — FR-004
// Misma lógica que backend/src/domain/precio.ts para cálculos locales (UX inmediato)

export function calcularPrecioFinal(
  precio: number,
  oferta: number | null,
): { precioFinal: number; ofertaAplicada: boolean } {
  const ofertaValida = oferta !== null && oferta > 0 && oferta < precio;
  return ofertaValida
    ? { precioFinal: oferta as number, ofertaAplicada: true }
    : { precioFinal: precio, ofertaAplicada: false };
}

export function esAgotado(stock: number | null): boolean {
  return stock === null || stock === 0;
}

/** Calcula subtotal de una línea: cantidad * precio_final */
export function calcularSubtotal(cantidad: number, precioFinal: number): number {
  return cantidad * precioFinal;
}

/** Calcula total de cotización: suma de subtotales (sin redondeo adicional — FR-007) */
export function calcularTotal(subtotales: number[]): number {
  return subtotales.reduce((acc, s) => acc + s, 0);
}
