// Cliente API para categorías y subcategorías
// Ref: FR-002 — filtros por categoría y subcategoría

const BASE = '/api/categorias';

export interface CategoriaDTO {
  id: number;
  nombre: string;
  esNinguna: boolean;
}

export interface SubcategoriaDTO {
  id: number;
  categoriaId: number;
  nombre: string;
  esNinguna: boolean;
}

export async function fetchCategorias(signal?: AbortSignal): Promise<CategoriaDTO[]> {
  const res = await fetch(BASE, { signal });
  if (!res.ok) throw new Error(`Error al cargar categorías: ${res.status}`);
  return res.json() as Promise<CategoriaDTO[]>;
}

export async function fetchSubcategorias(
  categoriaId?: number,
  signal?: AbortSignal,
): Promise<SubcategoriaDTO[]> {
  const url =
    categoriaId !== undefined
      ? `${BASE}/subcategorias?categoriaId=${categoriaId}`
      : `${BASE}/subcategorias`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Error al cargar subcategorías: ${res.status}`);
  return res.json() as Promise<SubcategoriaDTO[]>;
}
