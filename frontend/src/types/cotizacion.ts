// Tipos de Cotización en frontend
import type { Producto } from './producto';

export interface LineaCotizacion {
  productoId: number;
  codigo: string;
  nombre: string;
  marca: string | null;
  modelo: string | null;
  imagenUrl: string;
  precioBase: number;
  oferta: number | null;
  precioFinal: number;
  ofertaAplicada: boolean;
  cantidad: number;
  subtotal: number;
}

export interface Cotizacion {
  id?: string;
  numeroPedido?: string;
  fechaEmision?: string;
  comentarioCliente: string;
  lineas: LineaCotizacion[];
  total: number;
}

/** Estado local del cotizador en el frontend */
export interface EstadoCotizador {
  lineas: LineaCotizacion[];
  comentarioCliente: string;
  total: number;
}

/** Helper: construye una LineaCotizacion desde un Producto con cantidad inicial */
export function lineaDesdProducto(producto: Producto, cantidad = 1): LineaCotizacion {
  const subtotal = cantidad * producto.precioFinal;
  return {
    productoId: producto.id,
    codigo: producto.codigo,
    nombre: producto.nombre,
    marca: producto.marca,
    modelo: producto.modelo,
    imagenUrl: producto.imagenUrl,
    precioBase: producto.precio,
    oferta: producto.oferta,
    precioFinal: producto.precioFinal,
    ofertaAplicada: producto.ofertaAplicada,
    cantidad,
    subtotal,
  };
}
