// QuotationPage — pantalla principal del cotizador
// Ref: spec §3.2 / §8.1 / §8.2 / §8.3 (responsive)

import React, { useState } from 'react';
import { ProductPicker } from '@/components/catalogo/ProductPicker';
import { QuoteLineTable } from '@/components/cotizacion/QuoteLineTable';
import { QuoteSummary } from '@/components/cotizacion/QuoteSummary';
import { useCotizacion } from '@/hooks/useCotizacion';
import { crearCotizacion } from '@/api/cotizaciones.api';

export function QuotationPage() {
  const {
    lineas,
    comentarioCliente,
    total,
    agregarProducto,
    cambiarCantidad,
    eliminarLinea,
    setComentarioCliente,
    limpiar,
  } = useCotizacion();

  const [cotizacionId, setCotizacionId] = useState<string | undefined>();
  const [numeroPedido, setNumeroPedido] = useState<string | undefined>();
  const [guardando, setGuardando] = useState(false);
  const [errorGuardar, setErrorGuardar] = useState<string | null>(null);

  const handleGuardar = async () => {
    if (lineas.length === 0) return;
    setGuardando(true);
    setErrorGuardar(null);
    try {
      const result = await crearCotizacion({
        comentarioCliente: comentarioCliente || undefined,
        items: lineas.map((l) => ({ productoId: l.productoId, cantidad: l.cantidad })),
      });
      setCotizacionId(result.id);
      setNumeroPedido(result.numeroPedido);
    } catch (err) {
      setErrorGuardar(err instanceof Error ? err.message : 'Error al guardar');
    } finally {
      setGuardando(false);
    }
  };

  const handleNuevaCotizacion = () => {
    limpiar();
    setCotizacionId(undefined);
    setNumeroPedido(undefined);
    setErrorGuardar(null);
  };

  return (
    <div className="quotation-layout">
      {/* ── Panel izquierdo: catálogo ── */}
      <div className="catalog-panel">
        <ProductPicker onAgregarProducto={agregarProducto} />
      </div>

      {/* ── Panel derecho: cotización ── */}
      <aside className="quote-sidebar" aria-label="Panel de cotización">
        <div className="quote-sidebar__header">
          <h2 className="quote-sidebar__title">Cotización</h2>
          {lineas.length > 0 && (
            <span className="quote-sidebar__count">
              {lineas.length} {lineas.length === 1 ? 'producto' : 'productos'}
            </span>
          )}
        </div>

        <div className="quote-sidebar__body">
          <QuoteLineTable
            lineas={lineas}
            onCambiarCantidad={cambiarCantidad}
            onEliminar={eliminarLinea}
          />
        </div>

        {errorGuardar && (
          <p className="save-error" role="alert">{errorGuardar}</p>
        )}

        <div className="quote-sidebar__footer">
          <QuoteSummary
            total={total}
            comentarioCliente={comentarioCliente}
            cotizacionId={cotizacionId}
            numeroPedido={numeroPedido}
            onComentarioChange={setComentarioCliente}
            onGuardar={handleGuardar}
            guardando={guardando}
            lineasCount={lineas.length}
            onNuevaCotizacion={handleNuevaCotizacion}
          />
        </div>
      </aside>
    </div>
  );
}
