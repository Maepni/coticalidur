// Tests del QuotationService
// Ref: FR-004, FR-007, FR-008, FR-010, FA-03, CA-FA-03, CA-FP-01

import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Pool, PoolClient, QueryResult } from 'pg';
import { QuotationService } from '../../services/cotizacion.service.js';
import type { AuditLogService } from '../../services/audit-log.service.js';
import { AppError } from '../../middleware/error-handler.js';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function qr<T>(rows: T[]): QueryResult<T> {
  return { rows, rowCount: rows.length, command: '', oid: 0, fields: [] };
}

/** Fábrica de row de empresa para mocks */
function makeEmpresaRow(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    nombre: 'Empresa Demo',
    logo_url: null,
    tagline: 'Tu mejor opción',
    email: 'demo@empresa.com',
    telefono: '999111222',
    direccion: 'Av. Principal 100, Lima',
    es_comercio_online: false,
    ...overrides,
  };
}

/** Fábrica de row de producto para mocks */
function makeProductoRow(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 1,
    codigo: 'PROD-001',
    nombre: 'Producto Alfa',
    marca: 'Marca X',
    modelo: 'Modelo Y',
    precio: '100.00',
    oferta: null,
    stock: 10,
    ...overrides,
  };
}

/** Fábrica de row de cotizacion devuelta por INSERT RETURNING */
function makeCotizacionInsertRow(id = 'cot-uuid-001'): Record<string, unknown> {
  return { id, created_at: new Date('2026-03-02T10:00:00Z'), updated_at: new Date('2026-03-02T10:00:00Z') };
}

/** Fábrica de row de item devuelto por INSERT RETURNING */
function makeItemInsertRow(id = 'item-uuid-001'): Record<string, unknown> {
  return { id, created_at: new Date('2026-03-02T10:00:00Z') };
}

// ─── Setup ────────────────────────────────────────────────────────────────────

let mockClientQuery: ReturnType<typeof vi.fn>;
let mockClient: PoolClient;
let mockPoolQuery: ReturnType<typeof vi.fn>;
let pool: Pool;
let auditLog: AuditLogService;
let service: QuotationService;

beforeEach(() => {
  mockClientQuery = vi.fn();
  mockClient = {
    query: mockClientQuery,
    release: vi.fn(),
  } as unknown as PoolClient;

  mockPoolQuery = vi.fn();
  pool = {
    connect: vi.fn().mockResolvedValue(mockClient),
    query: mockPoolQuery,
  } as unknown as Pool;

  auditLog = {
    registrar: vi.fn().mockResolvedValue(undefined),
  } as unknown as AuditLogService;

  service = new QuotationService(pool, auditLog);
});

// ─── QuotationService.crear ───────────────────────────────────────────────────

describe('QuotationService.crear()', () => {
  // Secuencia de mocks para un caso de éxito completo (1 item):
  // 0: BEGIN
  // 1: SELECT empresa
  // 2: SELECT productos
  // 3: INSERT secuencia (correlativo)
  // 4: INSERT cotizacion RETURNING id, created_at, updated_at
  // 5: INSERT item RETURNING id, created_at
  // 6: COMMIT
  function setupExitosoUnaLinea(opts: {
    correlativo?: number;
    productoRow?: Record<string, unknown>;
    empresaRow?: Record<string, unknown>;
  } = {}) {
    mockClientQuery
      .mockResolvedValueOnce(qr([]))  // BEGIN
      .mockResolvedValueOnce(qr([opts.empresaRow ?? makeEmpresaRow()]))  // empresa
      .mockResolvedValueOnce(qr([opts.productoRow ?? makeProductoRow()]))  // productos
      .mockResolvedValueOnce(qr([{ ultimo_numero: opts.correlativo ?? 1 }]))  // secuencia
      .mockResolvedValueOnce(qr([makeCotizacionInsertRow()]))  // INSERT cotizacion
      .mockResolvedValueOnce(qr([makeItemInsertRow()]))  // INSERT item
      .mockResolvedValueOnce(qr([]));  // COMMIT
  }

  // ── FA-03: bloqueo por producto inexistente ────────────────────────────────

  describe('FA-03: bloqueo si algún producto ya no existe', () => {
    it('lanza AppError PRODUCT_NOT_FOUND cuando ningún producto existe', async () => {
      mockClientQuery
        .mockResolvedValueOnce(qr([]))  // BEGIN
        .mockResolvedValueOnce(qr([makeEmpresaRow()]))  // empresa
        .mockResolvedValueOnce(qr([]))  // productos — vacío: no encontrado
        .mockResolvedValueOnce(qr([]));  // ROLLBACK

      await expect(
        service.crear({ items: [{ productoId: 99, cantidad: 1 }] }, 'company-id', 'user-id'),
      ).rejects.toMatchObject({
        code: 'PRODUCT_NOT_FOUND',
        statusCode: 422,
      });
    });

    it('el mensaje de error indica el ID del producto no encontrado (CA-FA-03)', async () => {
      mockClientQuery
        .mockResolvedValueOnce(qr([]))
        .mockResolvedValueOnce(qr([makeEmpresaRow()]))
        .mockResolvedValueOnce(qr([]))  // ningún producto encontrado
        .mockResolvedValueOnce(qr([]));  // ROLLBACK

      const error = await service
        .crear({ items: [{ productoId: 42, cantidad: 1 }] }, 'company-id', 'user-id')
        .catch((e: unknown) => e);

      expect(error).toBeInstanceOf(AppError);
      expect((error as AppError).message).toContain('42');
    });

    it('cuando solo algunos productos no existen, menciona los IDs faltantes', async () => {
      // Solicita productos [1, 99] pero BD devuelve solo [1]
      mockClientQuery
        .mockResolvedValueOnce(qr([]))  // BEGIN
        .mockResolvedValueOnce(qr([makeEmpresaRow()]))  // empresa
        .mockResolvedValueOnce(qr([makeProductoRow({ id: 1 })]))  // solo id=1 encontrado
        .mockResolvedValueOnce(qr([]));  // ROLLBACK

      const error = await service
        .crear(
          { items: [{ productoId: 1, cantidad: 1 }, { productoId: 99, cantidad: 2 }] },
          'company-id',
          'user-id',
        )
        .catch((e: unknown) => e);

      expect((error as AppError).code).toBe('PRODUCT_NOT_FOUND');
      expect((error as AppError).message).toContain('99');
      expect((error as AppError).message).not.toContain(' 1 ');  // el id=1 sí existe
    });

    it('libera la conexión con client.release() tras el error (FA-03)', async () => {
      mockClientQuery
        .mockResolvedValueOnce(qr([]))
        .mockResolvedValueOnce(qr([makeEmpresaRow()]))
        .mockResolvedValueOnce(qr([]))
        .mockResolvedValueOnce(qr([]));  // ROLLBACK

      await service
        .crear({ items: [{ productoId: 1, cantidad: 1 }] }, 'company-id', 'user-id')
        .catch(() => {});

      expect(mockClient.release).toHaveBeenCalledOnce();
    });

    it('llama a ROLLBACK antes de liberar la conexión (FA-03)', async () => {
      mockClientQuery
        .mockResolvedValueOnce(qr([]))  // BEGIN
        .mockResolvedValueOnce(qr([makeEmpresaRow()]))
        .mockResolvedValueOnce(qr([]))  // productos vacíos
        .mockResolvedValueOnce(qr([]));  // ROLLBACK

      await service
        .crear({ items: [{ productoId: 1, cantidad: 1 }] }, 'company-id', 'user-id')
        .catch(() => {});

      // La cuarta llamada al client.query debe ser ROLLBACK
      const calls = mockClientQuery.mock.calls as string[][];
      expect(calls[3][0]).toContain('ROLLBACK');
    });
  });

  // ── FR-008: numeración ────────────────────────────────────────────────────

  describe('FR-008: numeración COT-YYYYMMDD-NNNN', () => {
    it('numeroPedido cumple formato COT-YYYYMMDD-NNNN con correlativo 1', async () => {
      setupExitosoUnaLinea({ correlativo: 1 });
      const cot = await service.crear(
        { items: [{ productoId: 1, cantidad: 1 }] },
        'company-id',
        'user-id',
      );
      expect(cot.numeroPedido).toMatch(/^COT-\d{8}-0001$/);
    });

    it('correlativo 7 → número termina en -0007', async () => {
      setupExitosoUnaLinea({ correlativo: 7 });
      const cot = await service.crear(
        { items: [{ productoId: 1, cantidad: 1 }] },
        'company-id',
        'user-id',
      );
      expect(cot.numeroPedido).toMatch(/-0007$/);
    });

    it('correlativo 100 → número termina en -0100', async () => {
      setupExitosoUnaLinea({ correlativo: 100 });
      const cot = await service.crear(
        { items: [{ productoId: 1, cantidad: 1 }] },
        'company-id',
        'user-id',
      );
      expect(cot.numeroPedido).toMatch(/-0100$/);
    });

    it('la fecha en el número es la fecha Lima (YYYYMMDD)', async () => {
      setupExitosoUnaLinea();
      const cot = await service.crear(
        { items: [{ productoId: 1, cantidad: 1 }] },
        'company-id',
        'user-id',
      );
      // La parte del número en posición [1] debe ser una fecha válida YYYYMMDD
      const parts = cot.numeroPedido.split('-');
      expect(parts[1]).toMatch(/^\d{8}$/);
      const año = parseInt(parts[1].slice(0, 4), 10);
      const mes = parseInt(parts[1].slice(4, 6), 10);
      const dia = parseInt(parts[1].slice(6, 8), 10);
      expect(año).toBeGreaterThanOrEqual(2026);
      expect(mes).toBeGreaterThanOrEqual(1);
      expect(mes).toBeLessThanOrEqual(12);
      expect(dia).toBeGreaterThanOrEqual(1);
      expect(dia).toBeLessThanOrEqual(31);
    });

    it('la cotización creada tiene estado "confirmada"', async () => {
      setupExitosoUnaLinea();
      const cot = await service.crear(
        { items: [{ productoId: 1, cantidad: 1 }] },
        'company-id',
        'user-id',
      );
      expect(cot.estado).toBe('confirmada');
    });

    it('usa UPSERT atómico sobre cotizacion_secuencias para el correlativo', async () => {
      setupExitosoUnaLinea();
      await service.crear(
        { items: [{ productoId: 1, cantidad: 1 }] },
        'company-id',
        'user-id',
      );
      // La cuarta llamada (índice 3) debe ser el UPSERT de secuencia
      const calls = mockClientQuery.mock.calls as [string, unknown[]][];
      const secuenciaCall = calls[3][0];
      expect(secuenciaCall).toContain('cotizacion_secuencias');
      expect(secuenciaCall).toContain('ON CONFLICT');
      expect(secuenciaCall).toContain('ultimo_numero');
    });
  });

  // ── FR-004: precio_final por línea ────────────────────────────────────────

  describe('FR-004: precio_final por línea', () => {
    it('oferta válida → precioFinal = oferta, ofertaAplicada = true', async () => {
      setupExitosoUnaLinea({
        productoRow: makeProductoRow({ precio: '100.00', oferta: '70.00' }),
      });
      const cot = await service.crear(
        { items: [{ productoId: 1, cantidad: 2 }] },
        'company-id',
        'user-id',
      );
      expect(cot.items[0].precioFinal).toBe(70);
      expect(cot.items[0].ofertaAplicada).toBe(true);
    });

    it('sin oferta → precioFinal = precio base, ofertaAplicada = false', async () => {
      setupExitosoUnaLinea({
        productoRow: makeProductoRow({ precio: '250.00', oferta: null }),
      });
      const cot = await service.crear(
        { items: [{ productoId: 1, cantidad: 1 }] },
        'company-id',
        'user-id',
      );
      expect(cot.items[0].precioFinal).toBe(250);
      expect(cot.items[0].ofertaAplicada).toBe(false);
    });
  });

  // ── FR-007: subtotales y total ────────────────────────────────────────────

  describe('FR-007: subtotales y total sin redondeo adicional', () => {
    it('subtotal = cantidad * precioFinal (una línea)', async () => {
      setupExitosoUnaLinea({
        productoRow: makeProductoRow({ precio: '99.99', oferta: null }),
      });
      const cot = await service.crear(
        { items: [{ productoId: 1, cantidad: 3 }] },
        'company-id',
        'user-id',
      );
      expect(cot.items[0].subtotal).toBeCloseTo(299.97, 5);
      expect(cot.total).toBeCloseTo(299.97, 5);
    });

    it('FR-007: total = suma de subtotales con dos líneas distintas', async () => {
      // Producto 1: precio=100, cantidad=2 → subtotal=200
      // Producto 2: precio=50, cantidad=3  → subtotal=150
      // total esperado = 350
      mockClientQuery
        .mockResolvedValueOnce(qr([]))  // BEGIN
        .mockResolvedValueOnce(qr([makeEmpresaRow()]))  // empresa
        .mockResolvedValueOnce(qr([  // dos productos
          makeProductoRow({ id: 1, precio: '100.00', oferta: null }),
          makeProductoRow({ id: 2, codigo: 'PROD-002', nombre: 'Producto Beta', precio: '50.00', oferta: null }),
        ]))
        .mockResolvedValueOnce(qr([{ ultimo_numero: 1 }]))  // secuencia
        .mockResolvedValueOnce(qr([makeCotizacionInsertRow()]))  // INSERT cotizacion
        .mockResolvedValueOnce(qr([makeItemInsertRow('item-001')]))  // INSERT item 1
        .mockResolvedValueOnce(qr([makeItemInsertRow('item-002')]))  // INSERT item 2
        .mockResolvedValueOnce(qr([]));  // COMMIT

      const cot = await service.crear(
        { items: [{ productoId: 1, cantidad: 2 }, { productoId: 2, cantidad: 3 }] },
        'company-id',
        'user-id',
      );

      expect(cot.items).toHaveLength(2);
      expect(cot.items[0].subtotal).toBeCloseTo(200, 5);  // 100 * 2
      expect(cot.items[1].subtotal).toBeCloseTo(150, 5);  // 50 * 3
      expect(cot.total).toBeCloseTo(350, 5);              // FR-007: suma exacta
    });

    it('FR-007: total con línea de oferta + línea sin oferta (cotización mixta)', async () => {
      // Producto 1 (con oferta): precio=100, oferta=70, cantidad=1 → subtotal=70
      // Producto 2 (sin oferta): precio=200, oferta=null, cantidad=2 → subtotal=400
      // total = 470
      mockClientQuery
        .mockResolvedValueOnce(qr([]))  // BEGIN
        .mockResolvedValueOnce(qr([makeEmpresaRow()]))  // empresa
        .mockResolvedValueOnce(qr([
          makeProductoRow({ id: 1, precio: '100.00', oferta: '70.00' }),
          makeProductoRow({ id: 2, codigo: 'PROD-002', nombre: 'Producto Beta', precio: '200.00', oferta: null }),
        ]))
        .mockResolvedValueOnce(qr([{ ultimo_numero: 1 }]))  // secuencia
        .mockResolvedValueOnce(qr([makeCotizacionInsertRow()]))
        .mockResolvedValueOnce(qr([makeItemInsertRow('item-001')]))
        .mockResolvedValueOnce(qr([makeItemInsertRow('item-002')]))
        .mockResolvedValueOnce(qr([]));  // COMMIT

      const cot = await service.crear(
        { items: [{ productoId: 1, cantidad: 1 }, { productoId: 2, cantidad: 2 }] },
        'company-id',
        'user-id',
      );

      // Verificar precios individuales (FR-004 + FR-007)
      const item1 = cot.items.find((i) => i.productoId === 1)!;
      const item2 = cot.items.find((i) => i.productoId === 2)!;
      expect(item1.precioFinal).toBe(70);
      expect(item1.ofertaAplicada).toBe(true);
      expect(item1.subtotal).toBeCloseTo(70, 5);

      expect(item2.precioFinal).toBe(200);
      expect(item2.ofertaAplicada).toBe(false);
      expect(item2.subtotal).toBeCloseTo(400, 5);

      // FR-007: total = suma exacta sin redondeo adicional
      expect(cot.total).toBeCloseTo(470, 5);
    });
  });

  // ── FR-010: dirección condicional ─────────────────────────────────────────

  describe('FR-010: snapshot de dirección en cotización', () => {
    it('empresa online → companyAddress = null en la cotización', async () => {
      setupExitosoUnaLinea({
        empresaRow: makeEmpresaRow({ es_comercio_online: true, direccion: 'Av. Web 999' }),
      });
      const cot = await service.crear(
        { items: [{ productoId: 1, cantidad: 1 }] },
        'company-id',
        'user-id',
      );
      expect(cot.companyIsOnline).toBe(true);
      expect(cot.companyAddress).toBeNull();
    });

    it('empresa NO online → companyAddress refleja la dirección registrada', async () => {
      setupExitosoUnaLinea({
        empresaRow: makeEmpresaRow({ es_comercio_online: false, direccion: 'Av. Lima 100' }),
      });
      const cot = await service.crear(
        { items: [{ productoId: 1, cantidad: 1 }] },
        'company-id',
        'user-id',
      );
      expect(cot.companyIsOnline).toBe(false);
      expect(cot.companyAddress).toBe('Av. Lima 100');
    });
  });

  // ── Empresa no encontrada ──────────────────────────────────────────────────

  describe('empresa no encontrada', () => {
    it('lanza COMPANY_NOT_FOUND si la empresa no existe', async () => {
      mockClientQuery
        .mockResolvedValueOnce(qr([]))  // BEGIN
        .mockResolvedValueOnce(qr([]))  // empresa — vacío
        .mockResolvedValueOnce(qr([]));  // ROLLBACK

      await expect(
        service.crear({ items: [{ productoId: 1, cantidad: 1 }] }, 'unknown-company', 'user-id'),
      ).rejects.toMatchObject({ code: 'COMPANY_NOT_FOUND', statusCode: 404 });
    });
  });

  // ── Auditoría ─────────────────────────────────────────────────────────────

  describe('auditoría (NFR-005)', () => {
    it('registra evento quote_created tras commit exitoso', async () => {
      setupExitosoUnaLinea();
      await service.crear(
        { items: [{ productoId: 1, cantidad: 1 }] },
        'company-id',
        'user-id',
      );
      expect(auditLog.registrar).toHaveBeenCalledWith(
        expect.objectContaining({ event: 'quote_created', companyId: 'company-id' }),
      );
    });

    it('NO registra evento cuando la creación falla (FA-03)', async () => {
      mockClientQuery
        .mockResolvedValueOnce(qr([]))  // BEGIN
        .mockResolvedValueOnce(qr([makeEmpresaRow()]))
        .mockResolvedValueOnce(qr([]))  // productos vacíos
        .mockResolvedValueOnce(qr([]));  // ROLLBACK

      await service
        .crear({ items: [{ productoId: 1, cantidad: 1 }] }, 'company-id', 'user-id')
        .catch(() => {});

      expect(auditLog.registrar).not.toHaveBeenCalled();
    });
  });

  // ── Comentario del cliente ─────────────────────────────────────────────────

  describe('comentario del cliente', () => {
    it('comentario se preserva en la cotización confirmada', async () => {
      setupExitosoUnaLinea();
      const cot = await service.crear(
        { items: [{ productoId: 1, cantidad: 1 }], comentarioCliente: 'Entrega urgente' },
        'company-id',
        'user-id',
      );
      expect(cot.comentarioCliente).toBe('Entrega urgente');
    });

    it('sin comentario → comentarioCliente = null', async () => {
      setupExitosoUnaLinea();
      const cot = await service.crear(
        { items: [{ productoId: 1, cantidad: 1 }] },
        'company-id',
        'user-id',
      );
      expect(cot.comentarioCliente).toBeNull();
    });
  });
});

// ─── QuotationService.generarLinkWhatsApp ─────────────────────────────────────

describe('QuotationService.generarLinkWhatsApp()', () => {
  // Helpers para mockear obtenerPorId (usa pool.query directamente, no client)
  function makeCotizacionRow(overrides: Record<string, unknown> = {}): Record<string, unknown> {
    return {
      id: 'cot-wa-001',
      company_id: 'company-id',
      numero_pedido: 'COT-20260304-0001',
      fecha_emision: '2026-03-04',
      estado: 'confirmada',
      comentario_cliente: null,
      company_name: 'Demo SRL',
      company_logo_url: null,
      company_tagline: null,
      company_address: null,
      company_is_online: false,
      company_email: null,
      company_phone: '999111222',
      created_by: 'user-id',
      created_at: new Date('2026-03-04T10:00:00Z'),
      updated_at: new Date('2026-03-04T10:00:00Z'),
      ...overrides,
    };
  }

  function setupObtenerPorId(cotRow: Record<string, unknown>, items: Record<string, unknown>[] = []) {
    mockPoolQuery
      .mockResolvedValueOnce(qr([cotRow]))   // SELECT cotizacion
      .mockResolvedValueOnce(qr(items));      // SELECT items
  }

  // ── CA-CF-03: URL correcta ─────────────────────────────────────────────────

  describe('CA-CF-03: genera enlace wa.me correcto para cotización confirmada', () => {
    it('retorna objeto { url } con esquema https://wa.me/', async () => {
      setupObtenerPorId(makeCotizacionRow());

      const result = await service.generarLinkWhatsApp('cot-wa-001', 'company-id', 'user-id');

      expect(result).toHaveProperty('url');
      expect(result.url).toMatch(/^https:\/\/wa\.me\//);
    });

    it('la URL usa el teléfono del snapshot de empresa (companyPhone)', async () => {
      setupObtenerPorId(makeCotizacionRow({ company_phone: '+51 999 111 222' }));

      const result = await service.generarLinkWhatsApp('cot-wa-001', 'company-id', 'user-id');

      expect(result.url).toContain('wa.me/51999111222');
    });

    it('el mensaje decodificado contiene numeroPedido y companyName', async () => {
      setupObtenerPorId(makeCotizacionRow({
        numero_pedido: 'COT-20260304-0005',
        company_name: 'GPC Tienda',
      }));

      const result = await service.generarLinkWhatsApp('cot-wa-001', 'company-id', 'user-id');

      const textParam = new URL(result.url).searchParams.get('text')!;
      expect(textParam).toContain('COT-20260304-0005');
      expect(textParam).toContain('GPC Tienda');
    });

    it('genera URL válida cuando companyPhone es null', async () => {
      setupObtenerPorId(makeCotizacionRow({ company_phone: null }));

      const result = await service.generarLinkWhatsApp('cot-wa-001', 'company-id', 'user-id');

      expect(result.url).toMatch(/^https:\/\/wa\.me\//);
    });
  });

  // ── QUOTE_NOT_FOUND ───────────────────────────────────────────────────────

  it('lanza QUOTE_NOT_FOUND cuando la cotización no existe', async () => {
    mockPoolQuery.mockResolvedValueOnce(qr([]));  // cotizacion no encontrada

    await expect(
      service.generarLinkWhatsApp('unknown-id', 'company-id', 'user-id'),
    ).rejects.toMatchObject({ code: 'QUOTE_NOT_FOUND', statusCode: 404 });
  });

  it('lanza QUOTE_NOT_FOUND cuando la cotización pertenece a otra empresa', async () => {
    mockPoolQuery.mockResolvedValueOnce(qr([]));  // company_id no coincide → 0 filas

    await expect(
      service.generarLinkWhatsApp('cot-wa-001', 'otra-empresa', 'user-id'),
    ).rejects.toMatchObject({ code: 'QUOTE_NOT_FOUND', statusCode: 404 });
  });

  // ── QUOTE_INVALID_STATE ───────────────────────────────────────────────────

  it('lanza QUOTE_INVALID_STATE cuando la cotización está en draft', async () => {
    setupObtenerPorId(makeCotizacionRow({ estado: 'draft' }));

    await expect(
      service.generarLinkWhatsApp('cot-wa-001', 'company-id', 'user-id'),
    ).rejects.toMatchObject({ code: 'QUOTE_INVALID_STATE', statusCode: 422 });
  });

  it('lanza QUOTE_INVALID_STATE cuando la cotización está cancelada', async () => {
    setupObtenerPorId(makeCotizacionRow({ estado: 'cancelada' }));

    await expect(
      service.generarLinkWhatsApp('cot-wa-001', 'company-id', 'user-id'),
    ).rejects.toMatchObject({ code: 'QUOTE_INVALID_STATE', statusCode: 422 });
  });

  it('el mensaje de QUOTE_INVALID_STATE indica el estado actual', async () => {
    setupObtenerPorId(makeCotizacionRow({ estado: 'draft' }));

    const error = await service
      .generarLinkWhatsApp('cot-wa-001', 'company-id', 'user-id')
      .catch((e: unknown) => e);

    expect((error as { message: string }).message).toContain('draft');
  });

  // ── Auditoría (NFR-005) ───────────────────────────────────────────────────

  it('registra evento quote_whatsapp_link_generated tras generar la URL (NFR-005)', async () => {
    setupObtenerPorId(makeCotizacionRow());

    await service.generarLinkWhatsApp('cot-wa-001', 'company-id', 'user-123');

    expect(auditLog.registrar).toHaveBeenCalledWith(
      expect.objectContaining({
        event: 'quote_whatsapp_link_generated',
        companyId: 'company-id',
        quoteId: 'cot-wa-001',
        userId: 'user-123',
      }),
    );
  });

  it('NO registra evento cuando la cotización no existe', async () => {
    mockPoolQuery.mockResolvedValueOnce(qr([]));

    await service
      .generarLinkWhatsApp('unknown-id', 'company-id', 'user-id')
      .catch(() => {});

    expect(auditLog.registrar).not.toHaveBeenCalled();
  });

  it('NO registra evento cuando la cotización tiene estado inválido', async () => {
    setupObtenerPorId(makeCotizacionRow({ estado: 'cancelada' }));

    await service
      .generarLinkWhatsApp('cot-wa-001', 'company-id', 'user-id')
      .catch(() => {});

    expect(auditLog.registrar).not.toHaveBeenCalled();
  });
});

// ─── QuotationService.obtenerPorId ────────────────────────────────────────────

describe('QuotationService.obtenerPorId()', () => {
  it('lanza QUOTE_NOT_FOUND cuando la cotización no existe', async () => {
    mockPoolQuery.mockResolvedValueOnce(qr([]));  // cotizacion no encontrada

    await expect(service.obtenerPorId('unknown-id', 'company-id')).rejects.toMatchObject({
      code: 'QUOTE_NOT_FOUND',
      statusCode: 404,
    });
  });

  it('retorna cotización con sus items cuando existe', async () => {
    const cotRow = {
      id: 'cot-123',
      company_id: 'company-id',
      numero_pedido: 'COT-20260302-0003',
      fecha_emision: '2026-03-02',
      estado: 'confirmada',
      comentario_cliente: 'Sin comentario',
      company_name: 'Empresa Demo',
      company_logo_url: null,
      company_tagline: null,
      company_address: 'Av. Lima 1',
      company_is_online: false,
      company_email: null,
      company_phone: null,
      created_by: 'user-id',
      created_at: new Date('2026-03-02T10:00:00Z'),
      updated_at: new Date('2026-03-02T10:00:00Z'),
    };
    const itemRow = {
      id: 'item-001',
      cotizacion_id: 'cot-123',
      producto_id: 1,
      codigo: 'PROD-001',
      nombre: 'Producto Alfa',
      marca: null,
      modelo: null,
      stock: 5,
      precio_base: '100.00',
      oferta: null,
      precio_final: '100.00',
      oferta_aplicada: false,
      cantidad: '2',
      subtotal: '200.00',
      created_at: new Date('2026-03-02T10:00:00Z'),
    };

    mockPoolQuery
      .mockResolvedValueOnce(qr([cotRow]))   // cotizacion
      .mockResolvedValueOnce(qr([itemRow]));  // items

    const cot = await service.obtenerPorId('cot-123', 'company-id');

    expect(cot.id).toBe('cot-123');
    expect(cot.numeroPedido).toBe('COT-20260302-0003');
    expect(cot.estado).toBe('confirmada');
    expect(cot.items).toHaveLength(1);
    expect(cot.items[0].subtotal).toBe(200);
    expect(cot.total).toBe(200);
  });

  it('FR-007: total = suma de subtotales con múltiples items', async () => {
    // Item A: subtotal=300, Item B: subtotal=150 → total=450
    const cotRow = {
      id: 'cot-multi',
      company_id: 'company-id',
      numero_pedido: 'COT-20260304-0001',
      fecha_emision: '2026-03-04',
      estado: 'confirmada',
      comentario_cliente: null,
      company_name: 'Demo',
      company_logo_url: null,
      company_tagline: null,
      company_address: null,
      company_is_online: false,
      company_email: null,
      company_phone: null,
      created_by: 'user-id',
      created_at: new Date(),
      updated_at: new Date(),
    };
    const makeItemRow = (id: string, pid: number, subtotal: string) => ({
      id,
      cotizacion_id: 'cot-multi',
      producto_id: pid,
      codigo: `PROD-00${pid}`,
      nombre: `Producto ${pid}`,
      marca: null,
      modelo: null,
      stock: 10,
      precio_base: '100.00',
      oferta: null,
      precio_final: '100.00',
      oferta_aplicada: false,
      cantidad: (Number(subtotal) / 100).toFixed(2),
      subtotal,
      created_at: new Date(),
    });

    mockPoolQuery
      .mockResolvedValueOnce(qr([cotRow]))
      .mockResolvedValueOnce(qr([
        makeItemRow('item-a', 1, '300.00'),  // subtotal A
        makeItemRow('item-b', 2, '150.00'),  // subtotal B
      ]));

    const cot = await service.obtenerPorId('cot-multi', 'company-id');

    expect(cot.items).toHaveLength(2);
    expect(cot.items[0].subtotal).toBe(300);
    expect(cot.items[1].subtotal).toBe(150);
    // FR-007: total = suma exacta sin redondeo adicional
    expect(cot.total).toBe(450);
  });
});
