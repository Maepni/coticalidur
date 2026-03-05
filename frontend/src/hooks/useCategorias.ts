// Hook para cargar categorías y subcategorías para los filtros del catálogo
// Ref: FR-002

import { useState, useEffect } from 'react';
import type { CategoriaDTO, SubcategoriaDTO } from '@/api/categorias.api';
import { fetchCategorias, fetchSubcategorias } from '@/api/categorias.api';

interface UseCategoriasResult {
  categorias: CategoriaDTO[];
  subcategorias: SubcategoriaDTO[];
  cargando: boolean;
}

export function useCategorias(categoriaIdSeleccionada?: number): UseCategoriasResult {
  const [categorias, setCategorias] = useState<CategoriaDTO[]>([]);
  const [subcategorias, setSubcategorias] = useState<SubcategoriaDTO[]>([]);
  const [cargando, setCargando] = useState(false);

  // Carga categorías una sola vez al montar
  useEffect(() => {
    const controller = new AbortController();
    setCargando(true);

    fetchCategorias(controller.signal)
      .then(setCategorias)
      .catch((err: unknown) => {
        if (err instanceof Error && err.name !== 'AbortError') {
          console.error('[useCategorias] Error cargando categorías:', err.message);
        }
      })
      .finally(() => setCargando(false));

    return () => controller.abort();
  }, []);

  // Recarga subcategorías cuando cambia la categoría seleccionada
  useEffect(() => {
    const controller = new AbortController();

    fetchSubcategorias(categoriaIdSeleccionada, controller.signal)
      .then(setSubcategorias)
      .catch((err: unknown) => {
        if (err instanceof Error && err.name !== 'AbortError') {
          console.error('[useCategorias] Error cargando subcategorías:', err.message);
        }
      });

    return () => controller.abort();
  }, [categoriaIdSeleccionada]);

  return { categorias, subcategorias, cargando };
}
