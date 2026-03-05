// Hook para cargar productos del catálogo con búsqueda debounced y filtros
// Ref: FR-001 (búsqueda), FR-002 (filtros)

import { useState, useEffect, useCallback, useRef } from 'react';
import type { Producto, FiltrosProducto } from '@/types/producto';
import { fetchProductosCotizador } from '@/api/productos.api';

const DEBOUNCE_MS = 300;

interface UseProductosResult {
  productos: Producto[];
  total: number;
  cargando: boolean;
  error: string | null;
  recargar: () => void;
}

export function useProductos(filtros: FiltrosProducto): UseProductosResult {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [total, setTotal] = useState(0);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  // Ref para debounce del texto de búsqueda
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [debouncedQ, setDebouncedQ] = useState(filtros.q);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedQ(filtros.q);
    }, DEBOUNCE_MS);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [filtros.q]);

  useEffect(() => {
    const controller = new AbortController();
    setCargando(true);
    setError(null);

    fetchProductosCotizador(
      { ...filtros, q: debouncedQ },
      controller.signal,
    )
      .then(({ items, total: t }) => {
        setProductos(items);
        setTotal(t);
      })
      .catch((err: unknown) => {
        if (err instanceof Error && err.name !== 'AbortError') {
          setError(err.message);
        }
      })
      .finally(() => setCargando(false));

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQ, filtros.categoriaId, filtros.subcategoriaId, filtros.offset, tick]);

  const recargar = useCallback(() => setTick((t) => t + 1), []);

  return { productos, total, cargando, error, recargar };
}
