// Tarjeta de producto — spec §8.1
// FR-004: precio final + indicador "Oferta aplicada"
// FR-005: badge "Agotado" en parte superior, botón deshabilitado

import React, { useState } from 'react';
import type { Producto } from '@/types/producto';
import '@/styles/catalog.css';

interface ProductCardProps {
  producto: Producto;
  onAgregar: (producto: Producto) => void;
}

export function ProductCard({ producto, onAgregar }: ProductCardProps) {
  const [imgError, setImgError] = useState(false);

  const cardClass = [
    'product-card',
    producto.agotado ? 'product-card--agotado' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <article className={cardClass} data-testid="product-card" data-producto-id={producto.id}>
      <div className="product-card__image-wrap">
        {/* FR-005: badge Agotado en parte SUPERIOR de la tarjeta */}
        {producto.agotado && (
          <div className="product-badge-agotado" role="status" aria-label="Producto agotado">
            Agotado
          </div>
        )}

        {!imgError ? (
          <img
            className="product-card__image"
            src={producto.imagenUrl}
            alt={producto.nombre}
            loading="lazy"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="product-card__image--fallback" aria-hidden="true">
            Sin imagen
          </div>
        )}
      </div>

      <div className="product-card__body">
        <h3 className="product-card__nombre">{producto.nombre}</h3>
        <p className="product-card__meta">
          <strong>Cód.:</strong> {producto.codigo}
        </p>
        {producto.marca && (
          <p className="product-card__meta">
            <strong>Marca:</strong> {producto.marca}
          </p>
        )}
        {producto.modelo && (
          <p className="product-card__meta">
            <strong>Modelo:</strong> {producto.modelo}
          </p>
        )}

        {/* FR-004: precio final */}
        <div className="product-card__precios">
          <span className="product-card__precio-final">
            S/ {producto.precioFinal.toFixed(2)}
          </span>
          {producto.ofertaAplicada && (
            <s className="product-card__precio-original">
              S/ {producto.precio.toFixed(2)}
            </s>
          )}
          {producto.ofertaAplicada && (
            <div className="product-badge-oferta" aria-label="Oferta aplicada">
              Oferta aplicada
            </div>
          )}
        </div>
      </div>

      <div className="product-card__footer">
        <button
          className={`btn-agregar ${
            producto.agotado ? 'btn-agregar--agotado' : 'btn-agregar--disponible'
          }`}
          disabled={producto.agotado}
          onClick={() => !producto.agotado && onAgregar(producto)}
          aria-disabled={producto.agotado}
          aria-label={
            producto.agotado
              ? `${producto.nombre} — no disponible`
              : `Agregar ${producto.nombre} a cotización`
          }
        >
          {producto.agotado ? 'No disponible' : 'Agregar'}
        </button>
      </div>
    </article>
  );
}
