// Contratos de tipos para Producto (fuente: tabla `productos` de GPC/Neon)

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
  imagenUrl: string;
  descripcion: string | null;
  fechaCreacion: Date;
  fechaActualizacion: Date;
}

/** Producto enriquecido con cálculo de precio final (regla FR-004) */
export interface ProductoCotizador extends Producto {
  precioFinal: number;
  ofertaAplicada: boolean;
  /** true cuando stock = 0 o stock es null (regla FR-005) */
  agotado: boolean;
}

export interface FiltrosProducto {
  q?: string;
  categoriaId?: number;
  subcategoriaId?: number;
  limit?: number;
  offset?: number;
}

export interface PaginatedProductos {
  items: ProductoCotizador[];
  total: number;
  limit: number;
  offset: number;
}
