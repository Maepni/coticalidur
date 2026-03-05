import { describe, it, expect } from 'vitest';
import {
  agregarProducto,
  cambiarCantidad,
  eliminarLinea,
  calcularTotalCotizacion,
  normalizarComentarioCliente,
  LIMITE_COMENTARIO_CLIENTE,
} from '../../domain/cotizacion';
import type { Producto } from '../../types/producto';
import type { LineaCotizacion } from '../../types/cotizacion';

// ─── Helpers ──────────────────────────────────────────────────────────────────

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

function makeLinea(overrides: Partial<LineaCotizacion> = {}): LineaCotizacion {
  return {
    productoId: 1,
    codigo: 'COD-001',
    nombre: 'Producto Test',
    marca: null,
    modelo: null,
    imagenUrl: 'https://example.com/img.jpg',
    precioBase: 100,
    oferta: null,
    precioFinal: 100,
    ofertaAplicada: false,
    cantidad: 1,
    subtotal: 100,
    ...overrides,
  };
}

// ─── agregarProducto ──────────────────────────────────────────────────────────

describe('agregarProducto (frontend domain)', () => {
  describe('FR-005: agotado no se puede agregar', () => {
    it('agotado = true → retorna lineas sin cambios', () => {
      expect(agregarProducto([], makeProducto({ agotado: true }))).toHaveLength(0);
    });

    it('agotado no se agrega a lista existente', () => {
      const lineas = [makeLinea()];
      const resultado = agregarProducto(lineas, makeProducto({ id: 2, agotado: true }));
      expect(resultado).toHaveLength(1);
    });
  });

  describe('FR-004: precio_final ya calculado por el backend', () => {
    it('oferta válida → usa precioFinal y ofertaAplicada del producto', () => {
      const p = makeProducto({ precio: 100, oferta: 75, precioFinal: 75, ofertaAplicada: true });
      const [linea] = agregarProducto([], p);
      expect(linea.precioFinal).toBe(75);
      expect(linea.ofertaAplicada).toBe(true);
      expect(linea.subtotal).toBe(75);
    });

    it('oferta inválida → precioFinal = precio base', () => {
      const p = makeProducto({ precio: 100, oferta: null, precioFinal: 100, ofertaAplicada: false });
      const [linea] = agregarProducto([], p);
      expect(linea.precioFinal).toBe(100);
      expect(linea.ofertaAplicada).toBe(false);
    });

    it('oferta = precio (inválida por el backend) → precioFinal = precio', () => {
      const p = makeProducto({ precio: 100, oferta: 100, precioFinal: 100, ofertaAplicada: false });
      const [linea] = agregarProducto([], p);
      expect(linea.precioFinal).toBe(100);
      expect(linea.ofertaAplicada).toBe(false);
    });
  });

  describe('FR-003: consolidación de líneas repetidas', () => {
    it('mismo producto dos veces → una línea, cantidad = 2', () => {
      const p = makeProducto();
      let lineas = agregarProducto([], p);
      lineas = agregarProducto(lineas, p);
      expect(lineas).toHaveLength(1);
      expect(lineas[0].cantidad).toBe(2);
      expect(lineas[0].subtotal).toBe(200);
    });

    it('mismo producto tres veces → cantidad = 3', () => {
      const p = makeProducto();
      let lineas = agregarProducto([], p);
      lineas = agregarProducto(lineas, p);
      lineas = agregarProducto(lineas, p);
      expect(lineas[0].cantidad).toBe(3);
      expect(lineas[0].subtotal).toBe(300);
    });

    it('productos distintos → líneas independientes', () => {
      let lineas = agregarProducto([], makeProducto({ id: 1 }));
      lineas = agregarProducto(lineas, makeProducto({ id: 2, codigo: 'COD-002' }));
      expect(lineas).toHaveLength(2);
    });

    it('consolidación con oferta válida mantiene precioFinal', () => {
      const p = makeProducto({ precio: 100, oferta: 60, precioFinal: 60, ofertaAplicada: true });
      let lineas = agregarProducto([], p);
      lineas = agregarProducto(lineas, p);
      expect(lineas[0].cantidad).toBe(2);
      expect(lineas[0].precioFinal).toBe(60);
      expect(lineas[0].subtotal).toBe(120);
    });

    it('primera línea nueva tiene cantidad = 1', () => {
      const [linea] = agregarProducto([], makeProducto());
      expect(linea.cantidad).toBe(1);
    });
  });

  describe('FR-007: subtotal sin redondeo adicional', () => {
    it('precio con decimales → subtotal exacto', () => {
      const [linea] = agregarProducto([], makeProducto({ precioFinal: 99.99 }));
      expect(linea.subtotal).toBeCloseTo(99.99, 5);
    });
  });
});

// ─── cambiarCantidad ──────────────────────────────────────────────────────────

describe('cambiarCantidad (frontend domain)', () => {
  describe('§11: validación cantidad > 0', () => {
    it('cantidad = 0 → sin cambios', () => {
      expect(cambiarCantidad([makeLinea()], 1, 0)[0].cantidad).toBe(1);
    });

    it('cantidad negativa → sin cambios', () => {
      expect(cambiarCantidad([makeLinea()], 1, -1)[0].cantidad).toBe(1);
    });
  });

  describe('FR-007: recalculo de subtotal', () => {
    it('recalcula subtotal = cantidad * precioFinal', () => {
      const resultado = cambiarCantidad([makeLinea({ precioFinal: 50 })], 1, 4);
      expect(resultado[0].cantidad).toBe(4);
      expect(resultado[0].subtotal).toBe(200);
    });
  });

  describe('FR-006: cantidad libre, puede superar stock', () => {
    it('permite cantidad mayor al stock sin advertencia', () => {
      const resultado = cambiarCantidad([makeLinea({ precioFinal: 100 })], 1, 999);
      expect(resultado[0].cantidad).toBe(999);
      expect(resultado[0].subtotal).toBe(99900);
    });
  });

  it('no afecta otras líneas', () => {
    const lineas = [
      makeLinea({ productoId: 1 }),
      makeLinea({ productoId: 2, subtotal: 50 }),
    ];
    const resultado = cambiarCantidad(lineas, 1, 5);
    expect(resultado[1].cantidad).toBe(1);
  });
});

// ─── eliminarLinea ────────────────────────────────────────────────────────────

describe('eliminarLinea (frontend domain)', () => {
  it('elimina la línea del producto indicado', () => {
    const lineas = [makeLinea({ productoId: 1 }), makeLinea({ productoId: 2 })];
    const resultado = eliminarLinea(lineas, 1);
    expect(resultado).toHaveLength(1);
    expect(resultado[0].productoId).toBe(2);
  });

  it('productoId inexistente → retorna array igual', () => {
    expect(eliminarLinea([makeLinea()], 999)).toHaveLength(1);
  });
});

// ─── calcularTotalCotizacion ──────────────────────────────────────────────────

describe('calcularTotalCotizacion (FR-007)', () => {
  it('suma subtotales de todas las líneas', () => {
    const lineas = [
      makeLinea({ subtotal: 100 }),
      makeLinea({ productoId: 2, subtotal: 50 }),
    ];
    expect(calcularTotalCotizacion(lineas)).toBe(150);
  });

  it('lista vacía → 0', () => {
    expect(calcularTotalCotizacion([])).toBe(0);
  });

  it('FR-007: sin redondeo adicional', () => {
    const lineas = [
      makeLinea({ subtotal: 99.99 }),
      makeLinea({ productoId: 2, subtotal: 0.01 }),
    ];
    expect(calcularTotalCotizacion(lineas)).toBeCloseTo(100, 5);
  });
});

// ─── normalizarComentarioCliente ──────────────────────────────────────────────

describe('normalizarComentarioCliente (§11 / FA-06)', () => {
  it('comentario normal → sin cambios', () => {
    expect(normalizarComentarioCliente('Entrega urgente')).toBe('Entrega urgente');
  });

  it('comentario vacío → retorna vacío', () => {
    expect(normalizarComentarioCliente('')).toBe('');
  });

  it('FA-06: > 500 caracteres → trunca a 500', () => {
    expect(normalizarComentarioCliente('A'.repeat(600)).length).toBe(LIMITE_COMENTARIO_CLIENTE);
  });

  it('exactamente 500 caracteres → sin cambios', () => {
    const justo500 = 'X'.repeat(500);
    expect(normalizarComentarioCliente(justo500)).toBe(justo500);
  });
});
