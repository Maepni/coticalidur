// QuoteLineTable — lista editable de líneas de cotización
// Ref: spec §8.2 — editor cantidad, subtotal por línea

import React from 'react';
import type { LineaCotizacion } from '@/types/cotizacion';
import '@/styles/quotation.css';

interface QuoteLineTableProps {
  lineas: LineaCotizacion[];
  onCambiarCantidad: (productoId: number, cantidad: number) => void;
  onEliminar: (productoId: number) => void;
}

// Ícono X para eliminar línea
function IconTrash() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>
    </svg>
  );
}

export function QuoteLineTable({ lineas, onCambiarCantidad, onEliminar }: QuoteLineTableProps) {
  if (lineas.length === 0) {
    return (
      <div className="quote-empty">
        <svg className="quote-empty__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z" />
        </svg>
        <p>Aún no has agregado productos a la cotización.</p>
        <p style={{ marginTop: '0.25rem', fontSize: '0.8125rem' }}>Selecciona productos del catálogo.</p>
      </div>
    );
  }

  return (
    <ul className="quote-line-list" aria-label="Líneas de cotización">
      {lineas.map((linea) => (
        <li key={linea.productoId} className="quote-line">
          <div className="quote-line__info">
            <p className="quote-line__nombre">
              {linea.nombre}
              {linea.ofertaAplicada && (
                <span className="quote-line__oferta-tag">Oferta</span>
              )}
            </p>
            <p className="quote-line__meta">
              {linea.codigo}
              {linea.marca ? ` · ${linea.marca}` : ''}
              {linea.modelo ? ` · ${linea.modelo}` : ''}
            </p>
          </div>

          <div className="quote-line__controls">
            <input
              className="quote-line__qty"
              type="number"
              min={1}
              value={linea.cantidad}
              onChange={(e) => {
                const val = parseInt(e.target.value, 10);
                if (val > 0) onCambiarCantidad(linea.productoId, val);
              }}
              aria-label={`Cantidad de ${linea.nombre}`}
            />
            <span className="quote-line__subtotal">
              S/ {linea.subtotal.toFixed(2)}
            </span>
            <button
              className="quote-line__remove"
              onClick={() => onEliminar(linea.productoId)}
              aria-label={`Eliminar ${linea.nombre}`}
            >
              <IconTrash />
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
