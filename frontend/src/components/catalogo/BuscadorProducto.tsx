// BuscadorProducto — campo de búsqueda por código/nombre (FR-001)
import React from 'react';
import '@/styles/catalog.css';

interface BuscadorProductoProps {
  valor: string;
  onChange: (valor: string) => void;
}

export function BuscadorProducto({ valor, onChange }: BuscadorProductoProps) {
  return (
    <div className="catalog-busqueda">
      <input
        type="search"
        placeholder="Buscar por código o nombre…"
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Buscar producto por código o nombre"
      />
    </div>
  );
}
