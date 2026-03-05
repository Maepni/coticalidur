// QuoteSummary — total, comentario, confirmar y acciones post-confirmación
// Ref: spec §8.2

import React from 'react';
import { PdfPreviewAction } from '../acciones/PdfPreviewAction';
import { WhatsappShareAction } from '../acciones/WhatsappShareAction';
import '@/styles/quotation.css';

interface QuoteSummaryProps {
  total: number;
  comentarioCliente: string;
  cotizacionId?: string;
  numeroPedido?: string;
  onComentarioChange: (v: string) => void;
  onGuardar: () => void;
  guardando: boolean;
  lineasCount: number;
  onNuevaCotizacion: () => void;
}

export function QuoteSummary({
  total,
  comentarioCliente,
  cotizacionId,
  numeroPedido,
  onComentarioChange,
  onGuardar,
  guardando,
  lineasCount,
  onNuevaCotizacion,
}: QuoteSummaryProps) {
  return (
    <div className="quote-summary" aria-label="Resumen de cotización">
      {/* Total */}
      <div className="quote-summary__total-row">
        <span className="quote-summary__total-label">Total</span>
        <span className="quote-summary__total-value">S/ {total.toFixed(2)}</span>
      </div>

      {/* Comentario del cliente */}
      <div>
        <label htmlFor="comentario" className="quote-summary__label">
          Comentario del cliente
        </label>
        <textarea
          id="comentario"
          className="quote-summary__comment"
          value={comentarioCliente}
          maxLength={500}
          onChange={(e) => onComentarioChange(e.target.value)}
          placeholder="Instrucciones especiales, referencias, notas…"
          rows={3}
        />
        <p className="quote-summary__char-count">{comentarioCliente.length}/500</p>
      </div>

      {/* Acciones */}
      <div className="quote-summary__actions">
        {!cotizacionId ? (
          <button
            className="btn btn--primary btn--full"
            onClick={onGuardar}
            disabled={guardando || lineasCount === 0}
          >
            {guardando ? 'Confirmando…' : 'Confirmar cotización'}
          </button>
        ) : (
          <>
            {numeroPedido && (
              <p style={{ fontSize: '0.8125rem', color: 'var(--c-muted)', textAlign: 'center' }}>
                <strong style={{ color: 'var(--c-navy)' }}>{numeroPedido}</strong> confirmada
              </p>
            )}
            <PdfPreviewAction cotizacionId={cotizacionId} numeroPedido={numeroPedido} />
            <WhatsappShareAction cotizacionId={cotizacionId} numeroPedido={numeroPedido} />
            <button
              className="btn btn--full btn--reset"
              onClick={onNuevaCotizacion}
            >
              Nueva cotización
            </button>
          </>
        )}
      </div>
    </div>
  );
}
