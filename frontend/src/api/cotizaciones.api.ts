// Cliente API para cotizaciones
// Ref: spec técnica §5.1

const BASE = '/api/cotizaciones';

export interface CreateCotizacionItemPayload {
  productoId: number;
  cantidad: number;
}

export interface CreateCotizacionPayload {
  comentarioCliente?: string;
  items: CreateCotizacionItemPayload[];
}

export interface CreateCotizacionResponse {
  id: string;
  numeroPedido: string;
  fechaEmision: string;
  total: number;
}

export interface WhatsAppLinkResponse {
  url: string;
}

export async function crearCotizacion(
  payload: CreateCotizacionPayload,
): Promise<CreateCotizacionResponse> {
  const res = await fetch(BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Error al crear cotización: ${res.status}`);
  return res.json() as Promise<CreateCotizacionResponse>;
}

export async function getCotizacion(id: string): Promise<unknown> {
  const res = await fetch(`${BASE}/${id}`);
  if (!res.ok) throw new Error(`Error al obtener cotización: ${res.status}`);
  return res.json();
}

export async function descargarPdf(id: string): Promise<Blob> {
  const res = await fetch(`${BASE}/${id}/pdf`);
  if (!res.ok) throw new Error(`Error al generar PDF: ${res.status}`);
  return res.blob();
}

export async function getWhatsAppLink(id: string): Promise<WhatsAppLinkResponse> {
  const res = await fetch(`${BASE}/${id}/share/whatsapp-link`);
  if (!res.ok) throw new Error(`Error al generar link WhatsApp: ${res.status}`);
  return res.json() as Promise<WhatsAppLinkResponse>;
}
