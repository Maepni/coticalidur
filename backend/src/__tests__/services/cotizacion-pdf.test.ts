// Tests del QuotationPdfService y buildPdfContent
// Ref: CF-02, FR-010, NFR-001 / CA-CF-02

import { describe, it, expect } from 'vitest';
import {
  buildPdfContent,
  QuotationPdfService,
  type ContenidoPdf,
} from '../../services/cotizacion-pdf.service.js';
import type { Cotizacion, CotizacionItem } from '../../types/cotizacion.js';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeItem(overrides: Partial<CotizacionItem> = {}): CotizacionItem {
  return {
    id: 'item-001',
    cotizacionId: 'cot-001',
    productoId: 1,
    codigo: 'PROD-001',
    nombre: 'Producto Alpha',
    marca: 'Marca X',
    modelo: 'Modelo Y',
    stock: 10,
    precioBase: 100,
    oferta: null,
    precioFinal: 100,
    ofertaAplicada: false,
    cantidad: 2,
    subtotal: 200,
    creadoEn: new Date('2026-03-02T10:00:00Z'),
    ...overrides,
  };
}

function makeCotizacion(overrides: Partial<Cotizacion> = {}): Cotizacion {
  return {
    id: 'cot-001',
    companyId: 'company-001',
    numeroPedido: 'COT-20260302-0001',
    fechaEmision: '2026-03-02',
    estado: 'confirmada',
    comentarioCliente: 'Entrega urgente',
    companyName: 'Empresa Demo S.A.C.',
    companyLogoUrl: null,
    companyTagline: 'La mejor calidad del mercado',
    companyAddress: 'Av. Principal 123, Lima',
    companyIsOnline: false,
    companyEmail: 'ventas@empresa.com',
    companyPhone: '999 888 777',
    items: [makeItem()],
    total: 200,
    creadoPor: 'user-001',
    creadoEn: new Date('2026-03-02T10:00:00Z'),
    actualizadoEn: new Date('2026-03-02T10:00:00Z'),
    ...overrides,
  };
}

// ─── buildPdfContent (función pura) ──────────────────────────────────────────

describe('buildPdfContent (CF-02 — contenido obligatorio)', () => {
  describe('CF-02 §9.1 Encabezado', () => {
    it('incluye nombre de empresa', () => {
      const c = buildPdfContent(makeCotizacion({ companyName: 'Mi Empresa' }));
      expect(c.encabezado.companyName).toBe('Mi Empresa');
    });

    it('incluye tagline cuando está presente', () => {
      const c = buildPdfContent(makeCotizacion({ companyTagline: 'El mejor servicio' }));
      expect(c.encabezado.tagline).toBe('El mejor servicio');
    });

    it('tagline null se preserva como null', () => {
      const c = buildPdfContent(makeCotizacion({ companyTagline: null }));
      expect(c.encabezado.tagline).toBeNull();
    });

    it('incluye número de pedido (COT-YYYYMMDD-NNNN)', () => {
      const c = buildPdfContent(makeCotizacion({ numeroPedido: 'COT-20260302-0042' }));
      expect(c.encabezado.numeroPedido).toBe('COT-20260302-0042');
    });

    it('incluye fecha de emisión en formato YYYY-MM-DD', () => {
      const c = buildPdfContent(makeCotizacion({ fechaEmision: '2026-03-02' }));
      expect(c.encabezado.fechaEmision).toBe('2026-03-02');
    });
  });

  describe('CF-02 §9.2 Cuerpo — líneas de productos', () => {
    it('incluye todas las líneas de la cotización', () => {
      const cot = makeCotizacion({
        items: [makeItem({ productoId: 1 }), makeItem({ productoId: 2, codigo: 'P-002' })],
      });
      const c = buildPdfContent(cot);
      expect(c.lineas).toHaveLength(2);
    });

    it('cada línea contiene código del producto', () => {
      const c = buildPdfContent(makeCotizacion({ items: [makeItem({ codigo: 'ALPHA-01' })] }));
      expect(c.lineas[0].codigo).toBe('ALPHA-01');
    });

    it('cada línea contiene nombre del producto', () => {
      const c = buildPdfContent(makeCotizacion({ items: [makeItem({ nombre: 'Silla Ergonómica' })] }));
      expect(c.lineas[0].nombre).toBe('Silla Ergonómica');
    });

    it('cada línea contiene marca', () => {
      const c = buildPdfContent(makeCotizacion({ items: [makeItem({ marca: 'BrandMax' })] }));
      expect(c.lineas[0].marca).toBe('BrandMax');
    });

    it('cada línea contiene modelo', () => {
      const c = buildPdfContent(makeCotizacion({ items: [makeItem({ modelo: 'Pro 2026' })] }));
      expect(c.lineas[0].modelo).toBe('Pro 2026');
    });

    it('cada línea contiene cantidad', () => {
      const c = buildPdfContent(makeCotizacion({ items: [makeItem({ cantidad: 5 })] }));
      expect(c.lineas[0].cantidad).toBe(5);
    });

    it('cada línea contiene precio final (no precio base)', () => {
      // FR-004: se usa el precio_final, nunca el base directamente
      const c = buildPdfContent(
        makeCotizacion({ items: [makeItem({ precioBase: 100, precioFinal: 75, ofertaAplicada: true })] }),
      );
      expect(c.lineas[0].precioFinal).toBe(75);
    });

    it('cada línea contiene subtotal', () => {
      const c = buildPdfContent(makeCotizacion({ items: [makeItem({ subtotal: 375 })] }));
      expect(c.lineas[0].subtotal).toBe(375);
    });

    it('indicador ofertaAplicada = true cuando hay oferta válida (spec §9.2)', () => {
      const c = buildPdfContent(
        makeCotizacion({
          items: [makeItem({ ofertaAplicada: true, precioFinal: 75, oferta: 75 })],
        }),
      );
      expect(c.lineas[0].ofertaAplicada).toBe(true);
    });

    it('ofertaAplicada = false cuando no hay oferta', () => {
      const c = buildPdfContent(makeCotizacion({ items: [makeItem({ ofertaAplicada: false })] }));
      expect(c.lineas[0].ofertaAplicada).toBe(false);
    });
  });

  describe('CF-02 §9.3 Pie', () => {
    it('incluye comentario del cliente', () => {
      const c = buildPdfContent(makeCotizacion({ comentarioCliente: 'Envío express' }));
      expect(c.pie.comentarioCliente).toBe('Envío express');
    });

    it('comentario null se preserva como null', () => {
      const c = buildPdfContent(makeCotizacion({ comentarioCliente: null }));
      expect(c.pie.comentarioCliente).toBeNull();
    });

    it('incluye email de la empresa (CF-02: email si existe)', () => {
      const c = buildPdfContent(makeCotizacion({ companyEmail: 'ventas@empresa.com' }));
      expect(c.pie.email).toBe('ventas@empresa.com');
    });

    it('email null se preserva como null', () => {
      const c = buildPdfContent(makeCotizacion({ companyEmail: null }));
      expect(c.pie.email).toBeNull();
    });

    it('incluye teléfono / número de celular (CF-02)', () => {
      const c = buildPdfContent(makeCotizacion({ companyPhone: '999 111 222' }));
      expect(c.pie.telefono).toBe('999 111 222');
    });

    it('teléfono null se preserva como null', () => {
      const c = buildPdfContent(makeCotizacion({ companyPhone: null }));
      expect(c.pie.telefono).toBeNull();
    });
  });

  describe('FR-010 — Dirección condicional por empresa.es_comercio_online', () => {
    it('empresa NO online → dirección presente en el contenido', () => {
      const cot = makeCotizacion({ companyIsOnline: false, companyAddress: 'Av. Lima 123, Lima' });
      const c = buildPdfContent(cot);
      expect(c.pie.direccion).toBe('Av. Lima 123, Lima');
    });

    it('empresa online → dirección null en el contenido (CA-FA-04)', () => {
      // El snapshot de cotizacion.companyAddress ya es null cuando es_comercio_online = true
      // (resuelto en QuotationService.crear — FR-010)
      const cot = makeCotizacion({ companyIsOnline: true, companyAddress: null });
      const c = buildPdfContent(cot);
      expect(c.pie.direccion).toBeNull();
    });

    it('dirección null en contenido → no debe aparecer en PDF (verificación de buildPdfContent)', () => {
      // Esta prueba valida que buildPdfContent no reconstruye la dirección desde otros campos
      const cot = makeCotizacion({
        companyIsOnline: true,
        companyAddress: null,
        companyName: 'Tienda Online S.A.C.',
      });
      const c = buildPdfContent(cot);
      // Ningún campo del pie debe contener la dirección cuando es online
      expect(c.pie.direccion).toBeNull();
      expect(c.pie.email).not.toBeNull(); // email sí aparece
    });
  });

  describe('Total', () => {
    it('incluye total de la cotización', () => {
      const c = buildPdfContent(makeCotizacion({ total: 1500.5 }));
      expect(c.total).toBe(1500.5);
    });

    it('total consistente con suma de subtotales de las líneas mapeadas', () => {
      const cot = makeCotizacion({
        items: [
          makeItem({ productoId: 1, subtotal: 200 }),
          makeItem({ productoId: 2, subtotal: 300 }),
        ],
        total: 500,
      });
      const c = buildPdfContent(cot);
      const sumaLineas = c.lineas.reduce((acc, l) => acc + l.subtotal, 0);
      expect(sumaLineas).toBe(c.total);
    });
  });
});

// ─── QuotationPdfService.generar() ───────────────────────────────────────────

describe('QuotationPdfService.generar() — integración', () => {
  const service = new QuotationPdfService();

  it('retorna un Buffer', async () => {
    const buf = await service.generar(makeCotizacion());
    expect(buf).toBeInstanceOf(Buffer);
  });

  it('el Buffer comienza con la firma %PDF (PDF válido)', async () => {
    const buf = await service.generar(makeCotizacion());
    expect(buf.subarray(0, 4).toString('ascii')).toBe('%PDF');
  });

  it('el PDF tiene un tamaño mínimo razonable (> 1 KB)', async () => {
    const buf = await service.generar(makeCotizacion());
    expect(buf.length).toBeGreaterThan(1024);
  });

  it('CA-CF-02: no lanza con una cotización mínima (1 item, sin comentario)', async () => {
    const cot = makeCotizacion({
      comentarioCliente: null,
      companyEmail: null,
      companyPhone: null,
      companyAddress: null,
      companyTagline: null,
    });
    await expect(service.generar(cot)).resolves.toBeInstanceOf(Buffer);
  });

  it('NFR-001: no lanza con 100 líneas de productos (legibilidad hasta 100 líneas)', async () => {
    const cien = Array.from({ length: 100 }, (_, i) =>
      makeItem({
        productoId: i + 1,
        codigo: `PROD-${String(i + 1).padStart(3, '0')}`,
        nombre: `Producto ${i + 1} con nombre medianamente largo`,
        cantidad: i + 1,
        precioFinal: 99.99,
        subtotal: (i + 1) * 99.99,
      }),
    );
    const cot = makeCotizacion({
      items: cien,
      total: cien.reduce((s, it) => s + it.subtotal, 0),
    });
    await expect(service.generar(cot)).resolves.toBeInstanceOf(Buffer);
  }, 10_000 /* 10 s timeout — NFR-001 objetivo 5 s */);

  it('FR-010: genera PDF sin lanzar cuando empresa es online y address es null', async () => {
    const cot = makeCotizacion({ companyIsOnline: true, companyAddress: null });
    await expect(service.generar(cot)).resolves.toBeInstanceOf(Buffer);
  });

  it('genera PDF sin lanzar cuando empresa tiene oferta aplicada en alguna línea', async () => {
    const cot = makeCotizacion({
      items: [
        makeItem({ ofertaAplicada: true, oferta: 75, precioFinal: 75, subtotal: 150 }),
        makeItem({ productoId: 2, ofertaAplicada: false }),
      ],
    });
    await expect(service.generar(cot)).resolves.toBeInstanceOf(Buffer);
  });

  it('el Buffer crece con más líneas (sanity check de contenido)', async () => {
    const buf1 = await service.generar(makeCotizacion({ items: [makeItem()] }));
    const buf50 = await service.generar(
      makeCotizacion({
        items: Array.from({ length: 50 }, (_, i) =>
          makeItem({ productoId: i + 1, codigo: `P-${i}` }),
        ),
      }),
    );
    expect(buf50.length).toBeGreaterThan(buf1.length);
  });
});
