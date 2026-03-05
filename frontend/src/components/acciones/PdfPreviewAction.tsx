// PdfPreviewAction — descarga el PDF de la cotización
// Ref: FR-009 / CF-02 / spec §7

import React, { useState } from 'react';
import { descargarPdf } from '@/api/cotizaciones.api';

interface PdfPreviewActionProps {
  cotizacionId: string;
  numeroPedido?: string;
}

function IconPdf() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/>
      <line x1="12" y1="18" x2="12" y2="12"/>
      <line x1="9" y1="15" x2="15" y2="15"/>
    </svg>
  );
}

export function PdfPreviewAction({ cotizacionId, numeroPedido }: PdfPreviewActionProps) {
  const [descargando, setDescargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDescargar = async () => {
    setDescargando(true);
    setError(null);
    try {
      const blob = await descargarPdf(cotizacionId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cotizacion-${numeroPedido ?? cotizacionId}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al generar PDF');
    } finally {
      setDescargando(false);
    }
  };

  return (
    <div>
      <button
        className="btn btn--secondary btn--full"
        onClick={handleDescargar}
        disabled={descargando}
      >
        <IconPdf />
        {descargando ? 'Generando PDF…' : 'Descargar PDF'}
      </button>
      {error && <p className="action-error" role="alert">{error}</p>}
    </div>
  );
}
