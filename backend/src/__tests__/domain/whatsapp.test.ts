// Tests de buildWhatsAppLink — CF-03 / FR-011
// Ref: spec funcional §17.3 CF-03, CA-CF-03

import { describe, it, expect } from 'vitest';
import { buildWhatsAppLink } from '../../domain/whatsapp.js';

// ─── CA-CF-03: Enlace wa.me correcto ─────────────────────────────────────────

describe('buildWhatsAppLink — construcción de URL', () => {
  it('genera URL con base https://wa.me/', () => {
    const url = buildWhatsAppLink({
      telefono: '51999111222',
      numeroPedido: 'COT-20260304-0001',
      companyName: 'Demo SRL',
    });
    expect(url).toMatch(/^https:\/\/wa\.me\//);
  });

  it('incluye el teléfono limpio en la URL', () => {
    const url = buildWhatsAppLink({
      telefono: '51999111222',
      numeroPedido: 'COT-20260304-0001',
      companyName: 'Demo SRL',
    });
    expect(url).toContain('wa.me/51999111222');
  });

  it('incluye el parámetro text con el mensaje codificado', () => {
    const url = buildWhatsAppLink({
      telefono: '51999111222',
      numeroPedido: 'COT-20260304-0001',
      companyName: 'Demo SRL',
    });
    expect(url).toContain('?text=');
  });

  it('el mensaje decodificado contiene numeroPedido y companyName (CA-CF-03)', () => {
    const url = buildWhatsAppLink({
      telefono: '51999111222',
      numeroPedido: 'COT-20260304-0001',
      companyName: 'GPC Tienda',
    });
    const textParam = new URL(url).searchParams.get('text')!;
    expect(textParam).toContain('COT-20260304-0001');
    expect(textParam).toContain('GPC Tienda');
  });
});

// ─── Limpieza de teléfono ─────────────────────────────────────────────────────

describe('buildWhatsAppLink — normalización del teléfono', () => {
  it('elimina espacios del teléfono', () => {
    const url = buildWhatsAppLink({
      telefono: '+51 999 111 222',
      numeroPedido: 'COT-20260304-0001',
      companyName: 'Demo',
    });
    expect(url).toContain('wa.me/51999111222');
  });

  it('elimina guiones del teléfono', () => {
    const url = buildWhatsAppLink({
      telefono: '51-999-111-222',
      numeroPedido: 'COT-20260304-0001',
      companyName: 'Demo',
    });
    expect(url).toContain('wa.me/51999111222');
  });

  it('elimina paréntesis del teléfono', () => {
    const url = buildWhatsAppLink({
      telefono: '51(999)111222',
      numeroPedido: 'COT-20260304-0001',
      companyName: 'Demo',
    });
    expect(url).toContain('wa.me/51999111222');
  });

  it('elimina el signo + del prefijo internacional', () => {
    const url = buildWhatsAppLink({
      telefono: '+51999111222',
      numeroPedido: 'COT-20260304-0001',
      companyName: 'Demo',
    });
    expect(url).toContain('wa.me/51999111222');
  });

  it('maneja teléfono local sin código de país', () => {
    const url = buildWhatsAppLink({
      telefono: '999111222',
      numeroPedido: 'COT-20260304-0002',
      companyName: 'Demo',
    });
    expect(url).toContain('wa.me/999111222');
  });

  it('maneja combinación de espacios, guiones y +', () => {
    const url = buildWhatsAppLink({
      telefono: '+51 (999) 111-222',
      numeroPedido: 'COT-20260304-0003',
      companyName: 'Demo',
    });
    expect(url).toContain('wa.me/51999111222');
  });
});

// ─── Codificación del mensaje ─────────────────────────────────────────────────

describe('buildWhatsAppLink — codificación del mensaje', () => {
  it('codifica los espacios del mensaje (% encoding)', () => {
    const url = buildWhatsAppLink({
      telefono: '51999111222',
      numeroPedido: 'COT-20260304-0001',
      companyName: 'Demo',
    });
    // encodeURIComponent codifica espacios como %20
    expect(url).toContain('%20');
  });

  it('companyName con caracteres especiales queda codificado', () => {
    const url = buildWhatsAppLink({
      telefono: '51999111222',
      numeroPedido: 'COT-20260304-0001',
      companyName: 'Empresa & Cía.',
    });
    // El & en la URL debe estar codificado en el valor del parámetro text
    const textParam = new URL(url).searchParams.get('text')!;
    expect(textParam).toContain('Empresa & Cía.');
  });

  it('URL completa es parseable por el constructor URL', () => {
    const url = buildWhatsAppLink({
      telefono: '+51 999 111 222',
      numeroPedido: 'COT-20260304-0001',
      companyName: 'Demo SRL',
    });
    expect(() => new URL(url)).not.toThrow();
  });
});

// ─── Formato de salida ────────────────────────────────────────────────────────

describe('buildWhatsAppLink — formato de salida', () => {
  it('retorna string que empieza con https', () => {
    const url = buildWhatsAppLink({
      telefono: '999111222',
      numeroPedido: 'COT-20260304-0001',
      companyName: 'Demo',
    });
    expect(typeof url).toBe('string');
    expect(url.startsWith('https://')).toBe(true);
  });

  it('la URL tiene exactamente un parámetro "text"', () => {
    const url = buildWhatsAppLink({
      telefono: '999111222',
      numeroPedido: 'COT-20260304-0001',
      companyName: 'Demo',
    });
    const params = new URL(url).searchParams;
    expect(params.has('text')).toBe(true);
    expect([...params.keys()]).toHaveLength(1);
  });

  it('el mensaje prellenado menciona la cotización (CA-CF-03)', () => {
    const url = buildWhatsAppLink({
      telefono: '999111222',
      numeroPedido: 'COT-20260304-0001',
      companyName: 'Demo',
    });
    const texto = new URL(url).searchParams.get('text')!;
    expect(texto.toLowerCase()).toContain('cotización');
    expect(texto).toContain('COT-20260304-0001');
  });
});
