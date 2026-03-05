// Contratos de tipos para Cotización (dominio central de cotigo)

export type EstadoCotizacion = 'draft' | 'confirmada' | 'cancelada';

export interface CotizacionItem {
  id: string; // UUID
  cotizacionId: string;
  productoId: number;
  codigo: string;
  nombre: string;
  marca: string | null;
  modelo: string | null;
  stock: number | null;
  precioBase: number;
  oferta: number | null;
  precioFinal: number;
  ofertaAplicada: boolean;
  cantidad: number;
  subtotal: number;
  creadoEn: Date;
}

export interface Cotizacion {
  id: string; // UUID
  companyId: string;
  numeroPedido: string; // Formato: COT-YYYYMMDD-0001
  fechaEmision: string; // YYYY-MM-DD (America/Lima)
  estado: EstadoCotizacion;
  comentarioCliente: string | null;
  // Snapshot de datos de empresa en el momento de cotizar
  companyName: string;
  companyLogoUrl: string | null;
  companyTagline: string | null;
  companyAddress: string | null;
  companyIsOnline: boolean;
  companyEmail: string | null;
  companyPhone: string | null;
  items: CotizacionItem[];
  total: number;
  creadoPor: string; // UUID de usuario
  creadoEn: Date;
  actualizadoEn: Date;
}

// --- DTOs de entrada ---

export interface CreateCotizacionItemInput {
  productoId: number;
  cantidad: number;
}

export interface CreateCotizacionInput {
  comentarioCliente?: string;
  items: CreateCotizacionItemInput[];
}

// --- DTOs de salida ---

export interface CotizacionResumen {
  id: string;
  numeroPedido: string;
  fechaEmision: string;
  estado: EstadoCotizacion;
  total: number;
  cantidadItems: number;
  creadoEn: Date;
}

export interface WhatsAppLinkResponse {
  url: string;
}
