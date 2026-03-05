import { describe, it, expect } from 'vitest';
import {
  agregarProducto,
  cambiarCantidad,
  eliminarLinea,
  calcularTotalCotizacion,
  normalizarComentarioCliente,
  LIMITE_COMENTARIO_CLIENTE,
  type ProductoParaCotizar,
  type LineaDeCotizacion,
} from '../../domain/cotizacion.js';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeProducto(overrides: Partial<ProductoParaCotizar> = {}): ProductoParaCotizar {
  return {
    id: 1,
    codigo: 'COD-001',
    nombre: 'Producto Test',
    marca: null,
    modelo: null,
    precio: 100,
    oferta: null,
    stock: 5,
    ...overrides,
  };
}

function makeLinea(overrides: Partial<LineaDeCotizacion> = {}): LineaDeCotizacion {
  return {
    productoId: 1,
    codigo: 'COD-001',
    nombre: 'Producto Test',
    marca: null,
    modelo: null,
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

describe('agregarProducto', () => {
  describe('FR-005 / §16: agotado no se puede agregar', () => {
    it('stock = 0 → retorna lineas sin cambios', () => {
      expect(agregarProducto([], makeProducto({ stock: 0 }))).toHaveLength(0);
    });

    it('stock = null → agotado, retorna sin cambios (stock null = 0)', () => {
      expect(agregarProducto([], makeProducto({ stock: null }))).toHaveLength(0);
    });

    it('agotado no se agrega a lista existente', () => {
      const lineas = [makeLinea()];
      const resultado = agregarProducto(lineas, makeProducto({ id: 2, stock: 0 }));
      expect(resultado).toHaveLength(1);
    });
  });

  describe('FR-004: precio_final según regla de oferta', () => {
    it('oferta válida (> 0 y < precio) → precioFinal = oferta, ofertaAplicada = true', () => {
      const [linea] = agregarProducto([], makeProducto({ precio: 100, oferta: 75 }));
      expect(linea.precioFinal).toBe(75);
      expect(linea.ofertaAplicada).toBe(true);
      expect(linea.subtotal).toBe(75);
    });

    it('oferta = null → precioFinal = precio, ofertaAplicada = false', () => {
      const [linea] = agregarProducto([], makeProducto({ precio: 100, oferta: null }));
      expect(linea.precioFinal).toBe(100);
      expect(linea.ofertaAplicada).toBe(false);
    });

    it('oferta = 0 → inválida (debe ser > 0)', () => {
      const [linea] = agregarProducto([], makeProducto({ precio: 100, oferta: 0 }));
      expect(linea.precioFinal).toBe(100);
      expect(linea.ofertaAplicada).toBe(false);
    });

    it('oferta = precio → inválida (debe ser < precio)', () => {
      const [linea] = agregarProducto([], makeProducto({ precio: 100, oferta: 100 }));
      expect(linea.precioFinal).toBe(100);
      expect(linea.ofertaAplicada).toBe(false);
    });

    it('oferta > precio → inválida', () => {
      const [linea] = agregarProducto([], makeProducto({ precio: 100, oferta: 120 }));
      expect(linea.precioFinal).toBe(100);
      expect(linea.ofertaAplicada).toBe(false);
    });

    it('oferta negativa → inválida', () => {
      const [linea] = agregarProducto([], makeProducto({ precio: 100, oferta: -10 }));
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

    it('mismo producto tres veces → una línea, cantidad = 3', () => {
      const p = makeProducto();
      let lineas = agregarProducto([], p);
      lineas = agregarProducto(lineas, p);
      lineas = agregarProducto(lineas, p);
      expect(lineas).toHaveLength(1);
      expect(lineas[0].cantidad).toBe(3);
      expect(lineas[0].subtotal).toBe(300);
    });

    it('productos distintos → líneas independientes', () => {
      const p1 = makeProducto({ id: 1, precio: 100 });
      const p2 = makeProducto({ id: 2, codigo: 'COD-002', precio: 50 });
      let lineas = agregarProducto([], p1);
      lineas = agregarProducto(lineas, p2);
      expect(lineas).toHaveLength(2);
      expect(lineas[0].productoId).toBe(1);
      expect(lineas[1].productoId).toBe(2);
    });

    it('consolidación mantiene precioFinal correcto cuando hay oferta válida', () => {
      const p = makeProducto({ precio: 100, oferta: 60 });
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
      const [linea] = agregarProducto([], makeProducto({ precio: 99.99 }));
      expect(linea.subtotal).toBeCloseTo(99.99, 5);
    });

    it('snapshot de precioBase preservado', () => {
      const [linea] = agregarProducto([], makeProducto({ precio: 200, oferta: 150 }));
      expect(linea.precioBase).toBe(200);
      expect(linea.precioFinal).toBe(150);
    });
  });
});

// ─── cambiarCantidad ──────────────────────────────────────────────────────────

describe('cambiarCantidad', () => {
  describe('§11: validación cantidad > 0', () => {
    it('cantidad = 0 → retorna lineas sin cambios', () => {
      const resultado = cambiarCantidad([makeLinea()], 1, 0);
      expect(resultado[0].cantidad).toBe(1);
    });

    it('cantidad negativa → retorna sin cambios', () => {
      const resultado = cambiarCantidad([makeLinea()], 1, -5);
      expect(resultado[0].cantidad).toBe(1);
    });
  });

  describe('FR-007: recalculo de subtotal', () => {
    it('recalcula subtotal = cantidad * precioFinal', () => {
      const resultado = cambiarCantidad([makeLinea({ precioFinal: 50 })], 1, 4);
      expect(resultado[0].cantidad).toBe(4);
      expect(resultado[0].subtotal).toBe(200);
    });

    it('con decimales no aplica redondeo adicional', () => {
      const resultado = cambiarCantidad([makeLinea({ precioFinal: 33.33 })], 1, 3);
      expect(resultado[0].subtotal).toBeCloseTo(99.99, 5);
    });
  });

  describe('FR-006: cantidad libre (puede superar stock)', () => {
    it('permite cantidad mayor al stock sin advertencia', () => {
      const resultado = cambiarCantidad([makeLinea({ precioFinal: 100 })], 1, 999);
      expect(resultado[0].cantidad).toBe(999);
      expect(resultado[0].subtotal).toBe(99900);
    });
  });

  it('no afecta otras líneas', () => {
    const lineas = [
      makeLinea({ productoId: 1, precioFinal: 100 }),
      makeLinea({ productoId: 2, precioFinal: 50, subtotal: 50 }),
    ];
    const resultado = cambiarCantidad(lineas, 1, 3);
    expect(resultado[0].cantidad).toBe(3);
    expect(resultado[1].cantidad).toBe(1);
  });

  it('productoId inexistente → retorna líneas sin cambios', () => {
    const lineas = [makeLinea()];
    const resultado = cambiarCantidad(lineas, 999, 5);
    expect(resultado[0].cantidad).toBe(1);
  });
});

// ─── eliminarLinea ────────────────────────────────────────────────────────────

describe('eliminarLinea', () => {
  it('elimina la línea del producto indicado', () => {
    const lineas = [makeLinea({ productoId: 1 }), makeLinea({ productoId: 2 })];
    const resultado = eliminarLinea(lineas, 1);
    expect(resultado).toHaveLength(1);
    expect(resultado[0].productoId).toBe(2);
  });

  it('productoId inexistente → retorna array igual', () => {
    const lineas = [makeLinea()];
    expect(eliminarLinea(lineas, 999)).toHaveLength(1);
  });

  it('lista vacía → retorna vacío', () => {
    expect(eliminarLinea([], 1)).toHaveLength(0);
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

  it('una sola línea → subtotal de esa línea', () => {
    expect(calcularTotalCotizacion([makeLinea({ subtotal: 75 })])).toBe(75);
  });

  it('FR-007: sin redondeo adicional en decimales', () => {
    const lineas = [
      makeLinea({ subtotal: 99.99 }),
      makeLinea({ productoId: 2, subtotal: 0.01 }),
    ];
    expect(calcularTotalCotizacion(lineas)).toBeCloseTo(100, 5);
  });
});

// ─── normalizarComentarioCliente ──────────────────────────────────────────────

describe('normalizarComentarioCliente (§11 / FA-06)', () => {
  it('comentario corto → sin cambios', () => {
    expect(normalizarComentarioCliente('Entrega urgente')).toBe('Entrega urgente');
  });

  it('comentario vacío → retorna vacío', () => {
    expect(normalizarComentarioCliente('')).toBe('');
  });

  it('FA-06: > 500 caracteres → trunca a 500', () => {
    const largo = 'A'.repeat(600);
    const resultado = normalizarComentarioCliente(largo);
    expect(resultado.length).toBe(LIMITE_COMENTARIO_CLIENTE);
  });

  it('exactamente 500 caracteres → sin cambios', () => {
    const justo500 = 'X'.repeat(500);
    const resultado = normalizarComentarioCliente(justo500);
    expect(resultado).toBe(justo500);
    expect(resultado.length).toBe(LIMITE_COMENTARIO_CLIENTE);
  });

  it('499 caracteres → sin cambios', () => {
    const casi500 = 'Z'.repeat(499);
    expect(normalizarComentarioCliente(casi500)).toBe(casi500);
  });
});
