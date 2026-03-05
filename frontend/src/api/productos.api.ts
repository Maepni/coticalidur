// Cliente API para productos
// Ref: spec técnica §5.1 — GET /api/productos/cotizador

import type { FiltrosProducto, Producto } from '@/types/producto';

const BASE = '/api/productos';

export interface PaginatedProductosResponse {
  items: Producto[];
  total: number;
  limit: number;
  offset: number;
}

export async function fetchProductosCotizador(
  filtros: FiltrosProducto,
  signal?: AbortSignal,
): Promise<PaginatedProductosResponse> {
  const params = new URLSearchParams();
  if (filtros.q) params.set('q', filtros.q);
  if (filtros.categoriaId !== undefined) params.set('categoriaId', String(filtros.categoriaId));
  if (filtros.subcategoriaId !== undefined) params.set('subcategoriaId', String(filtros.subcategoriaId));
  if (filtros.limit !== undefined) params.set('limit', String(filtros.limit));
  if (filtros.offset !== undefined) params.set('offset', String(filtros.offset));

  const res = await fetch(`${BASE}/cotizador?${params}`, { signal });
  if (!res.ok) throw new Error(`Error al cargar productos: ${res.status}`);
  return res.json() as Promise<PaginatedProductosResponse>;
}
