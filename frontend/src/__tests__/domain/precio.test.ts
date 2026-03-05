import { describe, it, expect } from 'vitest';
import {
  calcularPrecioFinal,
  esAgotado,
  calcularSubtotal,
  calcularTotal,
} from '../../domain/precio';

describe('calcularPrecioFinal (frontend)', () => {
  it('oferta válida → precioFinal = oferta, ofertaAplicada = true', () => {
    expect(calcularPrecioFinal(100, 70)).toEqual({ precioFinal: 70, ofertaAplicada: true });
  });

  it('oferta null → usa precio base', () => {
    expect(calcularPrecioFinal(100, null)).toEqual({ precioFinal: 100, ofertaAplicada: false });
  });

  it('oferta = 0 → inválida', () => {
    expect(calcularPrecioFinal(100, 0)).toEqual({ precioFinal: 100, ofertaAplicada: false });
  });

  it('oferta = precio → inválida (debe ser < precio)', () => {
    expect(calcularPrecioFinal(50, 50)).toEqual({ precioFinal: 50, ofertaAplicada: false });
  });

  it('oferta > precio → inválida', () => {
    expect(calcularPrecioFinal(50, 60)).toEqual({ precioFinal: 50, ofertaAplicada: false });
  });
});

describe('esAgotado (frontend)', () => {
  it('stock = 0 → agotado', () => expect(esAgotado(0)).toBe(true));
  it('stock = null → agotado', () => expect(esAgotado(null)).toBe(true));
  it('stock = 1 → disponible', () => expect(esAgotado(1)).toBe(false));
});

describe('calcularSubtotal', () => {
  it('cantidad * precioFinal sin redondeo adicional (FR-007)', () => {
    expect(calcularSubtotal(3, 99.99)).toBeCloseTo(299.97, 5);
  });

  it('cantidad 1 → subtotal = precioFinal', () => {
    expect(calcularSubtotal(1, 50)).toBe(50);
  });
});

describe('calcularTotal', () => {
  it('suma de subtotales sin redondeo adicional (FR-007)', () => {
    expect(calcularTotal([100, 50.5, 25.25])).toBeCloseTo(175.75, 5);
  });

  it('lista vacía → 0', () => {
    expect(calcularTotal([])).toBe(0);
  });
});
