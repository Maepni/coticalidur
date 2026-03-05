import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useCotizacion } from '../../hooks/useCotizacion';
import type { Producto } from '../../types/producto';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function makeProducto(overrides: Partial<Producto> = {}): Producto {
  return {
    id: 1,
    codigo: 'COD-001',
    nombre: 'Producto Test',
    categoriaId: null,
    subcategoriaId: null,
    precio: 100,
    oferta: null,
    stock: 5,
    marca: null,
    modelo: null,
    imagenUrl: 'https://example.com/img.jpg',
    descripcion: null,
    precioFinal: 100,
    ofertaAplicada: false,
    agotado: false,
    ...overrides,
  };
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('useCotizacion — agregarProducto', () => {
  it('agrega un producto disponible como nueva línea', () => {
    const { result } = renderHook(() => useCotizacion());

    act(() => {
      result.current.agregarProducto(makeProducto());
    });

    expect(result.current.lineas).toHaveLength(1);
    expect(result.current.lineas[0].productoId).toBe(1);
    expect(result.current.lineas[0].cantidad).toBe(1);
    expect(result.current.lineas[0].subtotal).toBe(100);
  });

  it('FR-003: agrega el mismo producto dos veces → consolida incrementando cantidad', () => {
    const { result } = renderHook(() => useCotizacion());
    const p = makeProducto();

    act(() => { result.current.agregarProducto(p); });
    act(() => { result.current.agregarProducto(p); });

    expect(result.current.lineas).toHaveLength(1);
    expect(result.current.lineas[0].cantidad).toBe(2);
    expect(result.current.lineas[0].subtotal).toBe(200);
  });

  it('FR-005: producto agotado (stock=0) NO puede agregarse', () => {
    const { result } = renderHook(() => useCotizacion());
    const agotado = makeProducto({ stock: 0, agotado: true });

    act(() => { result.current.agregarProducto(agotado); });

    expect(result.current.lineas).toHaveLength(0);
  });

  it('§16: producto con stock=null tratado como agotado — NO puede agregarse', () => {
    const { result } = renderHook(() => useCotizacion());
    const agotadoNullStock = makeProducto({ stock: null, agotado: true });

    act(() => { result.current.agregarProducto(agotadoNullStock); });

    expect(result.current.lineas).toHaveLength(0);
  });

  it('aplica precio de oferta en subtotal cuando ofertaAplicada = true', () => {
    const { result } = renderHook(() => useCotizacion());
    const conOferta = makeProducto({ precio: 100, oferta: 75, precioFinal: 75, ofertaAplicada: true });

    act(() => { result.current.agregarProducto(conOferta); });

    expect(result.current.lineas[0].precioFinal).toBe(75);
    expect(result.current.lineas[0].subtotal).toBe(75);
  });
});

describe('useCotizacion — cambiarCantidad', () => {
  it('recalcula subtotal correctamente (FR-007)', () => {
    const { result } = renderHook(() => useCotizacion());
    act(() => { result.current.agregarProducto(makeProducto({ precioFinal: 50 })); });

    act(() => { result.current.cambiarCantidad(1, 4); });

    expect(result.current.lineas[0].cantidad).toBe(4);
    expect(result.current.lineas[0].subtotal).toBe(200);
  });

  it('FR-006: permite cantidad mayor al stock sin advertencia (solo cambia el estado)', () => {
    const { result } = renderHook(() => useCotizacion());
    act(() => { result.current.agregarProducto(makeProducto({ stock: 2 })); });

    act(() => { result.current.cambiarCantidad(1, 99); });

    expect(result.current.lineas[0].cantidad).toBe(99);
    // No hay campo de error en el estado — el hook no emite advertencia
    expect(result.current.lineas[0].subtotal).toBe(99 * 100);
  });

  it('ignora cantidad <= 0', () => {
    const { result } = renderHook(() => useCotizacion());
    act(() => { result.current.agregarProducto(makeProducto()); });
    const cantidadOriginal = result.current.lineas[0].cantidad;

    act(() => { result.current.cambiarCantidad(1, 0); });

    expect(result.current.lineas[0].cantidad).toBe(cantidadOriginal);
  });
});

describe('useCotizacion — total', () => {
  it('suma subtotales de todas las líneas (FR-007)', () => {
    const { result } = renderHook(() => useCotizacion());
    act(() => { result.current.agregarProducto(makeProducto({ id: 1, precioFinal: 100 })); });
    act(() => { result.current.agregarProducto(makeProducto({ id: 2, codigo: 'COD-002', nombre: 'Otro', precioFinal: 50 })); });

    expect(result.current.total).toBe(150);
  });

  it('total = 0 cuando no hay líneas', () => {
    const { result } = renderHook(() => useCotizacion());
    expect(result.current.total).toBe(0);
  });
});

describe('useCotizacion — eliminarLinea', () => {
  it('elimina la línea correcta y recalcula total', () => {
    const { result } = renderHook(() => useCotizacion());
    act(() => { result.current.agregarProducto(makeProducto({ id: 1, precioFinal: 100 })); });
    act(() => { result.current.agregarProducto(makeProducto({ id: 2, codigo: 'COD-002', nombre: 'Otro', precioFinal: 50 })); });

    act(() => { result.current.eliminarLinea(1); });

    expect(result.current.lineas).toHaveLength(1);
    expect(result.current.lineas[0].productoId).toBe(2);
    expect(result.current.total).toBe(50);
  });
});

describe('useCotizacion — setComentarioCliente', () => {
  it('guarda comentario normal', () => {
    const { result } = renderHook(() => useCotizacion());
    act(() => { result.current.setComentarioCliente('Entrega urgente'); });
    expect(result.current.comentarioCliente).toBe('Entrega urgente');
  });

  it('FA-06: trunca a 500 caracteres', () => {
    const { result } = renderHook(() => useCotizacion());
    const largo = 'A'.repeat(600);
    act(() => { result.current.setComentarioCliente(largo); });
    expect(result.current.comentarioCliente.length).toBe(500);
  });

  it('permite exactamente 500 caracteres', () => {
    const { result } = renderHook(() => useCotizacion());
    const justo500 = 'X'.repeat(500);
    act(() => { result.current.setComentarioCliente(justo500); });
    expect(result.current.comentarioCliente.length).toBe(500);
  });
});

describe('useCotizacion — limpiar', () => {
  it('resetea todo el estado a inicial', () => {
    const { result } = renderHook(() => useCotizacion());
    act(() => { result.current.agregarProducto(makeProducto()); });
    act(() => { result.current.setComentarioCliente('Algún comentario'); });

    act(() => { result.current.limpiar(); });

    expect(result.current.lineas).toHaveLength(0);
    expect(result.current.comentarioCliente).toBe('');
    expect(result.current.total).toBe(0);
  });
});
