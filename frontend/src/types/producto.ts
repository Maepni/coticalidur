// Tipos de Producto en frontend — espejo del contrato backend
// Ref: spec funcional FR-001, FR-004, FR-005

export interface Producto {
  id: number;
  codigo: string;
  nombre: string;
  categoriaId: number | null;
  subcategoriaId: number | null;
  precio: number;
  oferta: number | null;
  stock: number | null;
  marca: string | null;
  modelo: string | null;
  imagenUrl: string;   // URL de Google Drive: https://drive.google.com/thumbnail?id=...&sz=w500
  descripcion: string | null;
  // Calculados por backend (FR-004 / FR-005)
  precioFinal: number;
  ofertaAplicada: boolean;
  agotado: boolean;
}

export interface FiltrosProducto {
  q?: string;
  categoriaId?: number;
  subcategoriaId?: number;
  limit?: number;
  offset?: number;
}
