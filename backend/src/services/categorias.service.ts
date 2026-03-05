// CategoriasService — consulta categorías y subcategorías de GPC
// Usado por el frontend para construir los filtros del catálogo (FR-002)

import type { Pool } from 'pg';
import type { Categoria, Subcategoria } from '../types/categoria.js';

export class CategoriasService {
  constructor(private readonly db: Pool) {}

  /** Devuelve todas las categorías ordenadas por nombre */
  async listarCategorias(): Promise<Categoria[]> {
    const result = await this.db.query<{
      id: number;
      nombre: string;
      es_ninguna: boolean;
      fecha_creacion: Date;
    }>('SELECT id, nombre, es_ninguna, fecha_creacion FROM categorias ORDER BY nombre ASC');

    return result.rows.map((row) => ({
      id: row.id,
      nombre: row.nombre,
      esNinguna: row.es_ninguna,
      fechaCreacion: row.fecha_creacion,
    }));
  }

  /**
   * Devuelve subcategorías. Si se pasa categoriaId, filtra por ella.
   * Ordenadas por nombre dentro de cada categoría.
   */
  async listarSubcategorias(categoriaId?: number): Promise<Subcategoria[]> {
    const params: unknown[] = [];
    const where =
      categoriaId !== undefined
        ? (params.push(categoriaId), 'WHERE categoria_id = $1')
        : '';

    const result = await this.db.query<{
      id: number;
      categoria_id: number;
      nombre: string;
      es_ninguna: boolean;
      fecha_creacion: Date;
    }>(
      `SELECT id, categoria_id, nombre, es_ninguna, fecha_creacion
       FROM subcategorias ${where}
       ORDER BY categoria_id, nombre ASC`,
      params,
    );

    return result.rows.map((row) => ({
      id: row.id,
      categoriaId: row.categoria_id,
      nombre: row.nombre,
      esNinguna: row.es_ninguna,
      fechaCreacion: row.fecha_creacion,
    }));
  }
}
