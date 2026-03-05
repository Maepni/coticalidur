// ProductPicker — catálogo completo con búsqueda, filtros y selección
// Ref: spec §8.1 / FR-001, FR-002

import React, { useState } from 'react';
import type { Producto } from '@/types/producto';
import { useProductos } from '@/hooks/useProductos';
import { useCategorias } from '@/hooks/useCategorias';
import { BuscadorProducto } from './BuscadorProducto';
import { FiltroCategoria } from './FiltroCategoria';
import { ProductCard } from './ProductCard';
import '@/styles/catalog.css';

const PAGE_SIZE = 30;

interface ProductPickerProps {
  onAgregarProducto: (producto: Producto) => void;
}

export function ProductPicker({ onAgregarProducto }: ProductPickerProps) {
  const [busqueda, setBusqueda] = useState('');
  const [categoriaId, setCategoriaId] = useState<number | undefined>();
  const [subcategoriaId, setSubcategoriaId] = useState<number | undefined>();
  const [offset, setOffset] = useState(0);

  const { categorias, subcategorias } = useCategorias(categoriaId);

  const { productos, total, cargando, error } = useProductos({
    q: busqueda || undefined,
    categoriaId,
    subcategoriaId,
    limit: PAGE_SIZE,
    offset,
  });

  const handleCategoriaChange = (id: number | undefined) => {
    setCategoriaId(id);
    setSubcategoriaId(undefined);
    setOffset(0);
  };

  const handleSubcategoriaChange = (id: number | undefined) => {
    setSubcategoriaId(id);
    setOffset(0);
  };

  const handleBusquedaChange = (valor: string) => {
    setBusqueda(valor);
    setOffset(0);
  };

  const totalPaginas = Math.ceil(total / PAGE_SIZE);
  const paginaActual = Math.floor(offset / PAGE_SIZE) + 1;

  return (
    <section className="catalog-section" aria-label="Catálogo de productos">
      <div className="catalog-toolbar">
        <BuscadorProducto valor={busqueda} onChange={handleBusquedaChange} />
        <FiltroCategoria
          categorias={categorias}
          subcategorias={subcategorias}
          categoriaId={categoriaId}
          subcategoriaId={subcategoriaId}
          onCategoriaChange={handleCategoriaChange}
          onSubcategoriaChange={handleSubcategoriaChange}
        />
      </div>

      {error && (
        <div className="catalog-error" role="alert">
          Error al cargar productos: {error}
        </div>
      )}

      <div className="catalog-grid" aria-live="polite" aria-busy={cargando}>
        {cargando && (
          <p className="catalog-estado" aria-label="Cargando productos">
            Cargando productos…
          </p>
        )}

        {!cargando && productos.length === 0 && !error && (
          <p className="catalog-estado">
            No se encontraron productos. Intenta con otros filtros o busca otro término.
          </p>
        )}

        {!cargando &&
          productos.map((p) => (
            <ProductCard key={p.id} producto={p} onAgregar={onAgregarProducto} />
          ))}
      </div>

      {/* Paginación simple */}
      {!cargando && totalPaginas > 1 && (
        <nav aria-label="Paginación del catálogo" style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            disabled={paginaActual === 1}
            onClick={() => setOffset((p) => Math.max(0, p - PAGE_SIZE))}
            aria-label="Página anterior"
          >
            ← Anterior
          </button>
          <span style={{ alignSelf: 'center', fontSize: '0.875rem' }}>
            Página {paginaActual} de {totalPaginas} ({total} productos)
          </span>
          <button
            disabled={paginaActual >= totalPaginas}
            onClick={() => setOffset((p) => p + PAGE_SIZE)}
            aria-label="Página siguiente"
          >
            Siguiente →
          </button>
        </nav>
      )}
    </section>
  );
}
