import { describe, it, expect } from 'vitest';
import { calcularPrecioFinal, esAgotado, calcularSubtotal, calcularTotal } from '../../domain/precio.js';

// ─── calcularPrecioFinal ─────────────────────────────────────────────────────

describe('calcularPrecioFinal', () => {
  describe('oferta válida (oferta > 0 y oferta < precio) → FR-004', () => {
    it('devuelve precioFinal = oferta y ofertaAplicada = true', () => {
      const result = calcularPrecioFinal(100, 80);
      expect(result.precioFinal).toBe(80);
      expect(result.ofertaAplicada).toBe(true);
    });

    it('funciona con decimales', () => {
      const result = calcularPrecioFinal(99.99, 79.5);
      expect(result.precioFinal).toBe(79.5);
      expect(result.ofertaAplicada).toBe(true);
    });

    it('aplica cuando oferta es 0.01 menor que precio', () => {
      const result = calcularPrecioFinal(50, 49.99);
      expect(result.precioFinal).toBe(49.99);
      expect(result.ofertaAplicada).toBe(true);
    });
  });

  describe('oferta inválida → precio_final = precio, ofertaAplicada = false', () => {
    it('oferta null → usa precio base', () => {
      const result = calcularPrecioFinal(100, null);
      expect(result.precioFinal).toBe(100);
      expect(result.ofertaAplicada).toBe(false);
    });

    it('oferta = 0 → no aplica (debe ser > 0)', () => {
      const result = calcularPrecioFinal(100, 0);
      expect(result.precioFinal).toBe(100);
      expect(result.ofertaAplicada).toBe(false);
    });

    it('oferta negativa → no aplica', () => {
      const result = calcularPrecioFinal(100, -10);
      expect(result.precioFinal).toBe(100);
      expect(result.ofertaAplicada).toBe(false);
    });

    it('oferta = precio → no aplica (debe ser < precio)', () => {
      const result = calcularPrecioFinal(100, 100);
      expect(result.precioFinal).toBe(100);
      expect(result.ofertaAplicada).toBe(false);
    });

    it('oferta > precio → no aplica', () => {
      const result = calcularPrecioFinal(100, 120);
      expect(result.precioFinal).toBe(100);
      expect(result.ofertaAplicada).toBe(false);
    });
  });

  describe('determinismo', () => {
    it('misma entrada siempre produce el mismo resultado', () => {
      expect(calcularPrecioFinal(200, 150)).toEqual(calcularPrecioFinal(200, 150));
    });
  });
});

// ─── esAgotado ───────────────────────────────────────────────────────────────

describe('esAgotado', () => {
  describe('agotado → FR-005 y §16 (stock null = 0)', () => {
    it('stock = 0 → agotado', () => {
      expect(esAgotado(0)).toBe(true);
    });

    it('stock = null → agotado (§16: stock null se trata como 0)', () => {
      expect(esAgotado(null)).toBe(true);
    });
  });

  describe('disponible', () => {
    it('stock = 1 → no agotado', () => {
      expect(esAgotado(1)).toBe(false);
    });

    it('stock = 999 → no agotado', () => {
      expect(esAgotado(999)).toBe(false);
    });

    it('stock positivo cualquiera → no agotado', () => {
      for (const s of [1, 5, 10, 100, 1000]) {
        expect(esAgotado(s)).toBe(false);
      }
    });
  });
});

// ─── calcularSubtotal ─────────────────────────────────────────────────────────

describe('calcularSubtotal (FR-007)', () => {
  it('cantidad * precioFinal sin redondeo adicional', () => {
    expect(calcularSubtotal(3, 99.99)).toBeCloseTo(299.97, 5);
  });

  it('cantidad 1 → subtotal = precioFinal', () => {
    expect(calcularSubtotal(1, 50)).toBe(50);
  });
});

// ─── calcularTotal ────────────────────────────────────────────────────────────

describe('calcularTotal (FR-007)', () => {
  it('suma subtotales sin redondeo adicional', () => {
    expect(calcularTotal([100, 50.5, 25.25])).toBeCloseTo(175.75, 5);
  });

  it('lista vacía → 0', () => {
    expect(calcularTotal([])).toBe(0);
  });
});
