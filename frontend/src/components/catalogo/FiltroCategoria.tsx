// FiltroCategoria — selects de categoría y subcategoría para el catálogo
// FR-002: filtra por categoriaId y subcategoriaId

import React from 'react';
import type { CategoriaDTO, SubcategoriaDTO } from '@/api/categorias.api';
import '@/styles/catalog.css';

interface FiltroCategoriaProps {
  categorias: CategoriaDTO[];
  subcategorias: SubcategoriaDTO[];
  categoriaId: number | undefined;
  subcategoriaId: number | undefined;
  onCategoriaChange: (id: number | undefined) => void;
  onSubcategoriaChange: (id: number | undefined) => void;
}

export function FiltroCategoria({
  categorias,
  subcategorias,
  categoriaId,
  subcategoriaId,
  onCategoriaChange,
  onSubcategoriaChange,
}: FiltroCategoriaProps) {
  // Filtra subcategorías por la categoría seleccionada
  const subcategoriasFiltradas = categoriaId
    ? subcategorias.filter((s) => s.categoriaId === categoriaId)
    : [];

  const handleCategoriaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value ? parseInt(e.target.value, 10) : undefined;
    onCategoriaChange(val);
    onSubcategoriaChange(undefined); // Resetea subcategoría al cambiar categoría
  };

  const handleSubcategoriaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value ? parseInt(e.target.value, 10) : undefined;
    onSubcategoriaChange(val);
  };

  return (
    <div className="catalog-filtros">
      <select
        className="filtro-select"
        value={categoriaId ?? ''}
        onChange={handleCategoriaChange}
        aria-label="Filtrar por categoría"
      >
        <option value="">Todas las categorías</option>
        {categorias
          .filter((c) => !c.esNinguna)
          .map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre}
            </option>
          ))}
      </select>

      {categoriaId !== undefined && subcategoriasFiltradas.length > 0 && (
        <select
          className="filtro-select"
          value={subcategoriaId ?? ''}
          onChange={handleSubcategoriaChange}
          aria-label="Filtrar por subcategoría"
        >
          <option value="">Todas las subcategorías</option>
          {subcategoriasFiltradas
            .filter((s) => !s.esNinguna)
            .map((s) => (
              <option key={s.id} value={s.id}>
                {s.nombre}
              </option>
            ))}
        </select>
      )}
    </div>
  );
}
