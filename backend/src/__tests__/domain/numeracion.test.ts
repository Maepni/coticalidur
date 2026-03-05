// Tests de dominio: numeración de cotizaciones
// Ref: FR-008 / spec §16 / CA-FP-01

import { describe, it, expect } from 'vitest';
import {
  buildNumeroPedido,
  obtenerFechaLima,
  obtenerFechaEmisionLima,
} from '../../domain/numeracion.js';

// ─── buildNumeroPedido ────────────────────────────────────────────────────────

describe('buildNumeroPedido (FR-008)', () => {
  describe('formato general', () => {
    it('produce formato COT-YYYYMMDD-NNNN', () => {
      expect(buildNumeroPedido('20260302', 1)).toBe('COT-20260302-0001');
    });

    it('correlativo 1 → padding de 4 dígitos (0001)', () => {
      expect(buildNumeroPedido('20260302', 1)).toMatch(/0001$/);
    });

    it('correlativo 9 → 0009', () => {
      expect(buildNumeroPedido('20260302', 9)).toBe('COT-20260302-0009');
    });

    it('correlativo 99 → 0099', () => {
      expect(buildNumeroPedido('20260302', 99)).toBe('COT-20260302-0099');
    });

    it('correlativo 999 → 0999', () => {
      expect(buildNumeroPedido('20260302', 999)).toBe('COT-20260302-0999');
    });

    it('correlativo 1000 → exactamente 4 dígitos (1000)', () => {
      expect(buildNumeroPedido('20260302', 1000)).toBe('COT-20260302-1000');
    });

    it('correlativo > 9999 → no pierde dígitos (sin truncar)', () => {
      // Un correlativo alto no debería truncarse; padStart solo agrega, no corta.
      expect(buildNumeroPedido('20260302', 12345)).toBe('COT-20260302-12345');
    });

    it('fecha en el número refleja el YYYYMMDD exacto', () => {
      expect(buildNumeroPedido('20251231', 1)).toBe('COT-20251231-0001');
      expect(buildNumeroPedido('20260101', 1)).toBe('COT-20260101-0001');
    });
  });

  describe('estructura del número', () => {
    it('siempre comienza con "COT-"', () => {
      expect(buildNumeroPedido('20260302', 5)).toMatch(/^COT-/);
    });

    it('tiene exactamente dos guiones separadores', () => {
      const num = buildNumeroPedido('20260302', 5);
      // COT-20260302-0005 → split por guion = ['COT', '20260302', '0005']
      expect(num.split('-').length).toBe(3);
    });

    it('la parte de fecha tiene 8 dígitos', () => {
      const parts = buildNumeroPedido('20260302', 1).split('-');
      expect(parts[1]).toMatch(/^\d{8}$/);
    });
  });
});

// ─── obtenerFechaLima ─────────────────────────────────────────────────────────

describe('obtenerFechaLima (FR-008 — zona horaria America/Lima)', () => {
  // Lima (Perú) es UTC-5, sin horario de verano.

  it('retorna formato YYYYMMDD (8 dígitos)', () => {
    const fecha = obtenerFechaLima(new Date('2026-03-15T15:00:00Z'));
    expect(fecha).toMatch(/^\d{8}$/);
  });

  it('UTC medianoche → aún es el día anterior en Lima (UTC-5)', () => {
    // 2026-03-02T00:00:00Z = 2026-03-01T19:00:00-05:00 en Lima
    const limaNoche = new Date('2026-03-02T00:00:00Z');
    expect(obtenerFechaLima(limaNoche)).toBe('20260301');
  });

  it('UTC 04:59:59 → sigue siendo día anterior en Lima', () => {
    // 2026-03-02T04:59:59Z = 2026-03-01T23:59:59-05:00 en Lima
    const limaAntesMedianoche = new Date('2026-03-02T04:59:59Z');
    expect(obtenerFechaLima(limaAntesMedianoche)).toBe('20260301');
  });

  it('UTC 05:00:00 → nuevo día en Lima (medianoche Lima)', () => {
    // 2026-03-02T05:00:00Z = 2026-03-02T00:00:00-05:00 en Lima
    const limaMedianoche = new Date('2026-03-02T05:00:00Z');
    expect(obtenerFechaLima(limaMedianoche)).toBe('20260302');
  });

  it('UTC 05:00:01 → nuevo día en Lima', () => {
    const limaIniciaDia = new Date('2026-03-02T05:00:01Z');
    expect(obtenerFechaLima(limaIniciaDia)).toBe('20260302');
  });

  it('fin de año: 2025-12-31 en Lima', () => {
    // 2026-01-01T04:59:59Z = 2025-12-31T23:59:59-05:00 en Lima
    const fineDeAno = new Date('2026-01-01T04:59:59Z');
    expect(obtenerFechaLima(fineDeAno)).toBe('20251231');
  });

  it('inicio de año: 2026-01-01 en Lima', () => {
    // 2026-01-01T05:00:00Z = 2026-01-01T00:00:00-05:00 en Lima
    const inicioDeAno = new Date('2026-01-01T05:00:00Z');
    expect(obtenerFechaLima(inicioDeAno)).toBe('20260101');
  });
});

// ─── obtenerFechaEmisionLima ──────────────────────────────────────────────────

describe('obtenerFechaEmisionLima', () => {
  it('retorna formato YYYY-MM-DD', () => {
    const fecha = obtenerFechaEmisionLima(new Date('2026-03-15T15:00:00Z'));
    expect(fecha).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('UTC medianoche → día anterior en Lima en formato ISO', () => {
    const limaNoche = new Date('2026-03-02T00:00:00Z');
    expect(obtenerFechaEmisionLima(limaNoche)).toBe('2026-03-01');
  });

  it('UTC 05:00:00 → nuevo día Lima en formato ISO', () => {
    const limaMedianoche = new Date('2026-03-02T05:00:00Z');
    expect(obtenerFechaEmisionLima(limaMedianoche)).toBe('2026-03-02');
  });

  it('obtenerFechaLima y obtenerFechaEmisionLima coinciden en la misma fecha (diferente formato)', () => {
    const ahora = new Date('2026-03-15T15:00:00Z');
    const yyyymmdd = obtenerFechaLima(ahora);           // '20260315'
    const isoDate = obtenerFechaEmisionLima(ahora);     // '2026-03-15'
    // Verificar que representan el mismo día
    expect(yyyymmdd).toBe(isoDate.replace(/-/g, ''));
  });
});
