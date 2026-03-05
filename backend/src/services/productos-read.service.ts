// ProductsReadService — consulta productos desde la BD de GPC
// Ref: spec técnica §3.2 / FR-001, FR-002, FR-004, FR-005

import type { Pool } from 'pg';
import type { FiltrosProducto, PaginatedProductos, ProductoCotizador } from '../types/producto.js';
import { calcularPrecioFinal, esAgotado } from '../domain/precio.js';

const LIMIT_MAX = 100;
const LIMIT_DEFAULT = 20;

export class ProductsReadService {
  constructor(private readonly db: Pool) {}

  /**
   * Lista productos para el cotizador aplicando filtros y reglas de dominio.
   * FR-001: muestra código, nombre, marca, modelo, precio, oferta, stock, imagen_url.
   * FR-002: filtra por categoriaId, subcategoriaId y texto libre en código/nombre.
   * FR-004: aplica precio_final según regla de oferta válida.
   * FR-005/§16: stock=0 o stock=null → agotado=true.
   *
   * @param _companyId  reservado para routing multi-DB futuro; ignorado en query actual.
   */
  async listar(_companyId: string, filtros: FiltrosProducto): Promise<PaginatedProductos> {
    const limit = Math.min(Math.max(1, filtros.limit ?? LIMIT_DEFAULT), LIMIT_MAX);
    const offset = Math.max(0, filtros.offset ?? 0);

    const { conditions, params } = this.buildConditions(filtros);
    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // ── Conteo total (mismos parámetros, sin LIMIT/OFFSET) ──────────────────
    const countResult = await this.db.query<{ total: string }>(
      `SELECT COUNT(*) AS total FROM productos p ${where}`,
      params,
    );
    const total = parseInt(countResult.rows[0].total, 10);

    // ── Datos paginados ──────────────────────────────────────────────────────
    const dataParams = [...params, limit, offset];
    const dataResult = await this.db.query(
      `SELECT
         p.id,
         p.codigo,
         p.nombre,
         p.categoria_id,
         p.subcategoria_id,
         p.precio,
         p.oferta,
         p.stock,
         p.marca,
         p.modelo,
         p.imagen_url,
         p.descripcion,
         p.fecha_creacion,
         p.fecha_actualizacion
       FROM productos p
       ${where}
       ORDER BY p.nombre ASC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      dataParams,
    );

    return {
      items: dataResult.rows.map((row: Record<string, unknown>) => this.enriquecerProducto(row)),
      total,
      limit,
      offset,
    };
  }

  // ── Privado ──────────────────────────────────────────────────────────────

  private buildConditions(filtros: FiltrosProducto): {
    conditions: string[];
    params: unknown[];
  } {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filtros.q && filtros.q.trim()) {
      params.push(`%${filtros.q.trim()}%`);
      // Un solo parámetro referenciado dos veces (mismo índice)
      const idx = params.length;
      conditions.push(`(p.codigo ILIKE $${idx} OR p.nombre ILIKE $${idx})`);
    }

    if (filtros.categoriaId !== undefined && !Number.isNaN(filtros.categoriaId)) {
      params.push(filtros.categoriaId);
      conditions.push(`p.categoria_id = $${params.length}`);
    }

    if (filtros.subcategoriaId !== undefined && !Number.isNaN(filtros.subcategoriaId)) {
      params.push(filtros.subcategoriaId);
      conditions.push(`p.subcategoria_id = $${params.length}`);
    }

    return { conditions, params };
  }

  /** Mapea una fila de BD a ProductoCotizador aplicando reglas de dominio */
  private enriquecerProducto(row: Record<string, unknown>): ProductoCotizador {
    const precio = Number(row['precio']);
    const oferta = row['oferta'] != null ? Number(row['oferta']) : null;
    // FR-005 / §16: stock null → 0
    const stock = row['stock'] != null ? Number(row['stock']) : null;
    const { precioFinal, ofertaAplicada } = calcularPrecioFinal(precio, oferta);

    return {
      id: Number(row['id']),
      codigo: String(row['codigo']),
      nombre: String(row['nombre']),
      categoriaId: row['categoria_id'] != null ? Number(row['categoria_id']) : null,
      subcategoriaId: row['subcategoria_id'] != null ? Number(row['subcategoria_id']) : null,
      precio,
      oferta,
      stock,
      marca: row['marca'] != null ? String(row['marca']) : null,
      modelo: row['modelo'] != null ? String(row['modelo']) : null,
      imagenUrl: String(row['imagen_url']),
      descripcion: row['descripcion'] != null ? String(row['descripcion']) : null,
      fechaCreacion: new Date(String(row['fecha_creacion'])),
      fechaActualizacion: new Date(String(row['fecha_actualizacion'])),
      precioFinal,
      ofertaAplicada,
      agotado: esAgotado(stock),
    };
  }
}
