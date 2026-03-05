// Hook central del cotizador — gestiona el estado local de la cotización.
// Delega toda la lógica de negocio a funciones puras en domain/cotizacion.ts.
// Ref: FR-003, FR-004, FR-005, FR-006, FR-007, §11, FA-06

import { useState, useCallback } from 'react';
import type { Producto } from '@/types/producto';
import type { EstadoCotizador } from '@/types/cotizacion';
import {
  agregarProducto as domainAgregarProducto,
  cambiarCantidad as domainCambiarCantidad,
  eliminarLinea as domainEliminarLinea,
  calcularTotalCotizacion,
  normalizarComentarioCliente,
} from '@/domain/cotizacion';

interface UseCotizacionResult extends EstadoCotizador {
  agregarProducto: (producto: Producto) => void;
  cambiarCantidad: (productoId: number, cantidad: number) => void;
  eliminarLinea: (productoId: number) => void;
  setComentarioCliente: (comentario: string) => void;
  limpiar: () => void;
}

const ESTADO_INICIAL: EstadoCotizador = {
  lineas: [],
  comentarioCliente: '',
  total: 0,
};

export function useCotizacion(): UseCotizacionResult {
  const [estado, setEstado] = useState<EstadoCotizador>(ESTADO_INICIAL);

  const agregarProducto = useCallback((producto: Producto) => {
    setEstado((prev) => {
      const lineas = domainAgregarProducto(prev.lineas, producto);
      return { ...prev, lineas, total: calcularTotalCotizacion(lineas) };
    });
  }, []);

  const cambiarCantidad = useCallback((productoId: number, cantidad: number) => {
    setEstado((prev) => {
      const lineas = domainCambiarCantidad(prev.lineas, productoId, cantidad);
      return { ...prev, lineas, total: calcularTotalCotizacion(lineas) };
    });
  }, []);

  const eliminarLinea = useCallback((productoId: number) => {
    setEstado((prev) => {
      const lineas = domainEliminarLinea(prev.lineas, productoId);
      return { ...prev, lineas, total: calcularTotalCotizacion(lineas) };
    });
  }, []);

  const setComentarioCliente = useCallback((comentario: string) => {
    // FA-06: max 500 caracteres
    setEstado((prev) => ({ ...prev, comentarioCliente: normalizarComentarioCliente(comentario) }));
  }, []);

  const limpiar = useCallback(() => setEstado(ESTADO_INICIAL), []);

  return { ...estado, agregarProducto, cambiarCantidad, eliminarLinea, setComentarioCliente, limpiar };
}
