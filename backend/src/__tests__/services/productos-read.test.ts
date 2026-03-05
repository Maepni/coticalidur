import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Pool, QueryResult } from 'pg';
import { ProductsReadService } from '../../services/productos-read.service.js';

// ─── Helpers ────────────────────────────────────────────────────────────────

/** Fábrica de row de BD para productos */
function makeRow(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 1,
    codigo: 'COD-001',
    nombre: 'Producto Alpha',
    categoria_id: 10,
    subcategoria_id: 20,
    precio: '100.00',
    oferta: null,
    stock: 5,
    marca: 'Marca X',
    modelo: 'Modelo Y',
    imagen_url: 'https://example.com/img.jpg',
    cloudinary_public_id: null,
    descripcion: null,
    fecha_creacion: new Date('2024-01-01').toISOString(),
    fecha_actualizacion: new Date('2024-06-01').toISOString(),
    ...overrides,
  };
}

/** Devuelve un mock de QueryResult */
function qr<T>(rows: T[]): QueryResult<T> {
  return { rows, rowCount: rows.length, command: '', oid: 0, fields: [] };
}

// ─── Setup ──────────────────────────────────────────────────────────────────

let mockQuery: ReturnType<typeof vi.fn>;
let pool: Pool;
let service: ProductsReadService;

beforeEach(() => {
  mockQuery = vi.fn();
  pool = { query: mockQuery } as unknown as Pool;
  service = new ProductsReadService(pool);
});

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('ProductsReadService.listar', () => {
  describe('sin filtros', () => {
    it('devuelve productos paginados con total correcto', async () => {
      mockQuery
        .mockResolvedValueOnce(qr([{ total: '2' }]))
        .mockResolvedValueOnce(qr([makeRow({ id: 1 }), makeRow({ id: 2, codigo: 'COD-002', nombre: 'Producto Beta' })]));

      const result = await service.listar('company-1', {});

      expect(result.total).toBe(2);
      expect(result.items).toHaveLength(2);
      expect(result.limit).toBe(20);
      expect(result.offset).toBe(0);
    });

    it('no incluye WHERE en la query cuando no hay filtros', async () => {
      mockQuery
        .mockResolvedValueOnce(qr([{ total: '0' }]))
        .mockResolvedValueOnce(qr([]));

      await service.listar('company-1', {});

      const [countCall, dataCall] = mockQuery.mock.calls as [unknown[], string[]][];
      expect(String(countCall[0])).not.toContain('WHERE');
      expect(String(dataCall[0])).not.toContain('WHERE');
    });
  });

  describe('filtro por búsqueda de texto (FR-001)', () => {
    it('incluye ILIKE en la query cuando se pasa q', async () => {
      mockQuery
        .mockResolvedValueOnce(qr([{ total: '1' }]))
        .mockResolvedValueOnce(qr([makeRow()]));

      await service.listar('company-1', { q: 'alpha' });

      const [countCall] = mockQuery.mock.calls as [string, unknown[]][];
      expect(countCall[0]).toContain('ILIKE');
      expect(countCall[1]).toContain('%alpha%');
    });

    it('busca en código y nombre (OR)', async () => {
      mockQuery
        .mockResolvedValueOnce(qr([{ total: '1' }]))
        .mockResolvedValueOnce(qr([makeRow()]));

      await service.listar('company-1', { q: 'COD' });

      const [[sqlCount]] = mockQuery.mock.calls as [string, unknown[]][][];
      expect(sqlCount).toContain('p.codigo ILIKE');
      expect(sqlCount).toContain('p.nombre ILIKE');
    });

    it('ignora q vacío o solo espacios', async () => {
      mockQuery
        .mockResolvedValueOnce(qr([{ total: '5' }]))
        .mockResolvedValueOnce(qr([]));

      await service.listar('company-1', { q: '   ' });

      const [[sqlCount]] = mockQuery.mock.calls as [string, unknown[]][][];
      expect(sqlCount).not.toContain('WHERE');
    });
  });

  describe('filtro por categoría y subcategoría (FR-002)', () => {
    it('filtra por categoriaId', async () => {
      mockQuery
        .mockResolvedValueOnce(qr([{ total: '3' }]))
        .mockResolvedValueOnce(qr([makeRow()]));

      await service.listar('company-1', { categoriaId: 10 });

      const [[sqlCount, params]] = mockQuery.mock.calls as [string, unknown[]][][];
      expect(sqlCount).toContain('p.categoria_id');
      expect(params).toContain(10);
    });

    it('filtra por subcategoriaId', async () => {
      mockQuery
        .mockResolvedValueOnce(qr([{ total: '1' }]))
        .mockResolvedValueOnce(qr([makeRow()]));

      await service.listar('company-1', { subcategoriaId: 20 });

      const [[sqlCount, params]] = mockQuery.mock.calls as [string, unknown[]][][];
      expect(sqlCount).toContain('p.subcategoria_id');
      expect(params).toContain(20);
    });

    it('combina q + categoriaId + subcategoriaId en la misma query', async () => {
      mockQuery
        .mockResolvedValueOnce(qr([{ total: '1' }]))
        .mockResolvedValueOnce(qr([makeRow()]));

      await service.listar('company-1', { q: 'alpha', categoriaId: 10, subcategoriaId: 20 });

      const [[sqlCount, params]] = mockQuery.mock.calls as [string, unknown[]][][];
      expect(sqlCount).toContain('ILIKE');
      expect(sqlCount).toContain('p.categoria_id');
      expect(sqlCount).toContain('p.subcategoria_id');
      expect(params).toContain('%alpha%');
      expect(params).toContain(10);
      expect(params).toContain(20);
    });
  });

  describe('paginación', () => {
    it('respeta limit y offset personalizados', async () => {
      mockQuery
        .mockResolvedValueOnce(qr([{ total: '50' }]))
        .mockResolvedValueOnce(qr([]));

      const result = await service.listar('company-1', { limit: 10, offset: 30 });

      expect(result.limit).toBe(10);
      expect(result.offset).toBe(30);
      const [, [, dataParams]] = mockQuery.mock.calls as [string, unknown[]][][];
      expect(dataParams).toContain(10);
      expect(dataParams).toContain(30);
    });

    it('limita el límite máximo a 100', async () => {
      mockQuery
        .mockResolvedValueOnce(qr([{ total: '200' }]))
        .mockResolvedValueOnce(qr([]));

      const result = await service.listar('company-1', { limit: 9999 });
      expect(result.limit).toBe(100);
    });

    it('normaliza offset negativo a 0', async () => {
      mockQuery
        .mockResolvedValueOnce(qr([{ total: '5' }]))
        .mockResolvedValueOnce(qr([]));

      const result = await service.listar('company-1', { offset: -10 });
      expect(result.offset).toBe(0);
    });
  });

  describe('reglas de dominio aplicadas al resultado (FR-004 / FR-005)', () => {
    it('producto con oferta válida → precioFinal = oferta, ofertaAplicada = true', async () => {
      const row = makeRow({ precio: '100.00', oferta: '75.00', stock: 3 });
      mockQuery
        .mockResolvedValueOnce(qr([{ total: '1' }]))
        .mockResolvedValueOnce(qr([row]));

      const { items } = await service.listar('company-1', {});
      expect(items[0].precioFinal).toBe(75);
      expect(items[0].ofertaAplicada).toBe(true);
      expect(items[0].agotado).toBe(false);
    });

    it('producto con oferta null → precioFinal = precio, ofertaAplicada = false', async () => {
      const row = makeRow({ precio: '200.00', oferta: null, stock: 10 });
      mockQuery
        .mockResolvedValueOnce(qr([{ total: '1' }]))
        .mockResolvedValueOnce(qr([row]));

      const { items } = await service.listar('company-1', {});
      expect(items[0].precioFinal).toBe(200);
      expect(items[0].ofertaAplicada).toBe(false);
    });

    it('stock = 0 → agotado = true (FR-005)', async () => {
      const row = makeRow({ stock: 0 });
      mockQuery
        .mockResolvedValueOnce(qr([{ total: '1' }]))
        .mockResolvedValueOnce(qr([row]));

      const { items } = await service.listar('company-1', {});
      expect(items[0].agotado).toBe(true);
    });

    it('stock = null → agotado = true (§16: null se trata como 0)', async () => {
      const row = makeRow({ stock: null });
      mockQuery
        .mockResolvedValueOnce(qr([{ total: '1' }]))
        .mockResolvedValueOnce(qr([row]));

      const { items } = await service.listar('company-1', {});
      expect(items[0].agotado).toBe(true);
    });

    it('stock > 0 → agotado = false', async () => {
      const row = makeRow({ stock: 5 });
      mockQuery
        .mockResolvedValueOnce(qr([{ total: '1' }]))
        .mockResolvedValueOnce(qr([row]));

      const { items } = await service.listar('company-1', {});
      expect(items[0].agotado).toBe(false);
    });

    it('producto agotado SÍ aparece en listado (visible pero no agregable por el UI)', async () => {
      const rows = [makeRow({ stock: 0 }), makeRow({ id: 2, stock: 5, codigo: 'COD-002', nombre: 'Beta' })];
      mockQuery
        .mockResolvedValueOnce(qr([{ total: '2' }]))
        .mockResolvedValueOnce(qr(rows));

      const { items } = await service.listar('company-1', {});
      expect(items).toHaveLength(2);
      expect(items[0].agotado).toBe(true);
      expect(items[1].agotado).toBe(false);
    });

    it('categoría eliminada (categoria_id null) → producto sigue siendo cotizable (§12)', async () => {
      const row = makeRow({ categoria_id: null, subcategoria_id: null, stock: 3 });
      mockQuery
        .mockResolvedValueOnce(qr([{ total: '1' }]))
        .mockResolvedValueOnce(qr([row]));

      const { items } = await service.listar('company-1', {});
      expect(items[0].categoriaId).toBeNull();
      expect(items[0].agotado).toBe(false);
    });
  });

  describe('orden de resultados', () => {
    it('la query de datos incluye ORDER BY nombre ASC', async () => {
      mockQuery
        .mockResolvedValueOnce(qr([{ total: '0' }]))
        .mockResolvedValueOnce(qr([]));

      await service.listar('company-1', {});

      const [, [sqlData]] = mockQuery.mock.calls as [string, unknown[]][][];
      expect(sqlData).toContain('ORDER BY p.nombre ASC');
    });
  });
});
