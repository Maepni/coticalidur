// QuotationService — lógica de negocio central de cotizaciones
// Ref: spec funcional §17.1 FP-01, FA-03 / FR-004, FR-008, FR-010
// Ref: spec técnica §3.2

import type { Pool, PoolClient } from 'pg';
import type { Cotizacion, CotizacionItem, CreateCotizacionInput } from '../types/cotizacion.js';
import { calcularPrecioFinal } from '../domain/precio.js';
import { obtenerFechaLima, obtenerFechaEmisionLima, buildNumeroPedido } from '../domain/numeracion.js';
import { buildWhatsAppLink } from '../domain/whatsapp.js';
import { AppError } from '../middleware/error-handler.js';
import type { AuditLogService } from './audit-log.service.js';

// ─── Tipos internos ────────────────────────────────────────────────────────────

interface EmpresaRow {
  nombre: string;
  logo_url: string | null;
  tagline: string | null;
  email: string | null;
  telefono: string | null;
  direccion: string | null;
  es_comercio_online: boolean;
}

interface ProductoRow {
  id: number;
  codigo: string;
  nombre: string;
  marca: string | null;
  modelo: string | null;
  precio: string;
  oferta: string | null;
  stock: number | null;
}

interface LineaCalculada {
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
}

// ─── Servicio ──────────────────────────────────────────────────────────────────

export class QuotationService {
  constructor(
    private readonly db: Pool,
    private readonly auditLog: AuditLogService,
  ) {}

  /**
   * Crea una cotización nueva en estado 'confirmada'.
   *
   * Flujo (todo dentro de una transacción):
   *   1. Obtener snapshot de empresa (valida que exista).
   *   2. FA-03: validar que todos los productos existan en BD.
   *   3. FR-004: calcular precio_final y subtotal por línea.
   *   4. FR-008: obtener correlativo diario atómico y construir numeroPedido.
   *   5. INSERT cotizacion + INSERT cotizacion_items.
   *   6. COMMIT → registrar evento de auditoría (NFR-005).
   */
  async crear(
    input: CreateCotizacionInput,
    companyId: string,
    userId: string,
  ): Promise<Cotizacion> {
    const client = await this.db.connect();
    try {
      await client.query('BEGIN');

      // ── 1. Snapshot de empresa ───────────────────────────────────────────
      const empresaResult = await client.query<EmpresaRow>(
        `SELECT nombre, logo_url, tagline, email, telefono, direccion, es_comercio_online
         FROM empresas WHERE id = $1`,
        [companyId],
      );
      if (empresaResult.rows.length === 0) {
        throw new AppError(404, 'COMPANY_NOT_FOUND', 'Empresa no encontrada para esta sesión');
      }
      const emp = empresaResult.rows[0];

      // ── 2. FA-03: validar existencia de todos los productos ──────────────
      const productoIds = input.items.map((i) => i.productoId);
      const productosResult = await client.query<ProductoRow>(
        `SELECT id, codigo, nombre, marca, modelo, precio::text, oferta::text, stock
         FROM productos WHERE id = ANY($1)`,
        [productoIds],
      );
      const encontrados = new Set(productosResult.rows.map((r) => r.id));
      const noEncontrados = productoIds.filter((id) => !encontrados.has(id));
      if (noEncontrados.length > 0) {
        // FA-03: bloquear confirmación — §11/§17.4/CA-FA-03
        throw new AppError(
          422,
          'PRODUCT_NOT_FOUND',
          `Los siguientes productos ya no están disponibles: ${noEncontrados.join(', ')}. ` +
            'Retíralos o reemplázalos para confirmar la cotización.',
        );
      }

      // ── 3. FR-004: precio_final por línea ───────────────────────────────
      const productoMap = new Map(productosResult.rows.map((p) => [p.id, p]));
      const lineas: LineaCalculada[] = input.items.map((item) => {
        const p = productoMap.get(item.productoId)!;
        const precio = parseFloat(p.precio);
        const oferta = p.oferta != null ? parseFloat(p.oferta) : null;
        const { precioFinal, ofertaAplicada } = calcularPrecioFinal(precio, oferta);
        return {
          productoId: p.id,
          codigo: p.codigo,
          nombre: p.nombre,
          marca: p.marca,
          modelo: p.modelo,
          stock: p.stock,
          precioBase: precio,
          oferta,
          precioFinal,
          ofertaAplicada,
          cantidad: item.cantidad,
          subtotal: item.cantidad * precioFinal, // FR-007: sin redondeo adicional
        };
      });
      const total = lineas.reduce((acc, l) => acc + l.subtotal, 0);

      // ── 4. FR-008: correlativo diario atómico ───────────────────────────
      const ahora = new Date();
      const fechaISO = obtenerFechaEmisionLima(ahora); // 'YYYY-MM-DD' para campo DATE
      const fechaNumero = obtenerFechaLima(ahora);     // 'YYYYMMDD' para el número
      const correlativo = await this.siguienteCorrelativo(companyId, fechaISO, client);
      const numeroPedido = buildNumeroPedido(fechaNumero, correlativo);

      // ── 5a. INSERT cotizacion ────────────────────────────────────────────
      // FR-010: company_address = null si es comercio online
      const addressSnapshot = emp.es_comercio_online ? null : emp.direccion;

      const cotResult = await client.query<{
        id: string;
        created_at: Date;
        updated_at: Date;
      }>(
        `INSERT INTO cotizaciones
           (company_id, numero_pedido, fecha_emision, estado, comentario_cliente,
            company_name, company_logo_url, company_tagline, company_address,
            company_is_online, company_email, company_phone, created_by)
         VALUES ($1,$2,$3,'confirmada',$4,$5,$6,$7,$8,$9,$10,$11,$12)
         RETURNING id, created_at, updated_at`,
        [
          companyId,
          numeroPedido,
          fechaISO,
          input.comentarioCliente ?? null,
          emp.nombre,
          emp.logo_url,
          emp.tagline,
          addressSnapshot,
          emp.es_comercio_online,
          emp.email,
          emp.telefono,
          userId,
        ],
      );
      const { id: cotId, created_at: creadoEn, updated_at: actualizadoEn } = cotResult.rows[0];

      // ── 5b. INSERT cotizacion_items ──────────────────────────────────────
      const items: CotizacionItem[] = [];
      for (const l of lineas) {
        const itemResult = await client.query<{ id: string; created_at: Date }>(
          `INSERT INTO cotizacion_items
             (cotizacion_id, producto_id, codigo, nombre, marca, modelo, stock,
              precio_base, oferta, precio_final, oferta_aplicada, cantidad, subtotal)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
           RETURNING id, created_at`,
          [
            cotId,
            l.productoId,
            l.codigo,
            l.nombre,
            l.marca,
            l.modelo,
            l.stock,
            l.precioBase,
            l.oferta,
            l.precioFinal,
            l.ofertaAplicada,
            l.cantidad,
            l.subtotal,
          ],
        );
        items.push({
          id: itemResult.rows[0].id,
          cotizacionId: cotId,
          productoId: l.productoId,
          codigo: l.codigo,
          nombre: l.nombre,
          marca: l.marca,
          modelo: l.modelo,
          stock: l.stock,
          precioBase: l.precioBase,
          oferta: l.oferta,
          precioFinal: l.precioFinal,
          ofertaAplicada: l.ofertaAplicada,
          cantidad: l.cantidad,
          subtotal: l.subtotal,
          creadoEn: new Date(itemResult.rows[0].created_at),
        });
      }

      await client.query('COMMIT');

      // ── 6. Auditoría (NFR-005) — fuera de transacción ───────────────────
      void this.auditLog.registrar({
        event: 'quote_created',
        companyId,
        quoteId: cotId,
        userId,
        timestamp: new Date(),
      });

      return {
        id: cotId,
        companyId,
        numeroPedido,
        fechaEmision: fechaISO,
        estado: 'confirmada',
        comentarioCliente: input.comentarioCliente ?? null,
        companyName: emp.nombre,
        companyLogoUrl: emp.logo_url,
        companyTagline: emp.tagline,
        companyAddress: addressSnapshot,
        companyIsOnline: emp.es_comercio_online,
        companyEmail: emp.email,
        companyPhone: emp.telefono,
        items,
        total,
        creadoPor: userId,
        creadoEn: new Date(creadoEn),
        actualizadoEn: new Date(actualizadoEn),
      };
    } catch (err) {
      try {
        await client.query('ROLLBACK');
      } catch {
        // ignorar error de ROLLBACK para no enmascarar el error original
      }
      throw err;
    } finally {
      client.release();
    }
  }

  /** Obtiene una cotización por ID validando que pertenezca a la empresa. */
  async obtenerPorId(id: string, companyId: string): Promise<Cotizacion> {
    const cotResult = await this.db.query<{
      id: string;
      company_id: string;
      numero_pedido: string;
      fecha_emision: string;
      estado: string;
      comentario_cliente: string | null;
      company_name: string;
      company_logo_url: string | null;
      company_tagline: string | null;
      company_address: string | null;
      company_is_online: boolean;
      company_email: string | null;
      company_phone: string | null;
      created_by: string;
      created_at: Date;
      updated_at: Date;
    }>(
      `SELECT id, company_id, numero_pedido, fecha_emision::text, estado,
              comentario_cliente, company_name, company_logo_url, company_tagline,
              company_address, company_is_online, company_email, company_phone,
              created_by, created_at, updated_at
       FROM cotizaciones WHERE id = $1 AND company_id = $2`,
      [id, companyId],
    );
    if (cotResult.rows.length === 0) {
      throw new AppError(404, 'QUOTE_NOT_FOUND', 'Cotización no encontrada');
    }
    const c = cotResult.rows[0];

    const itemsResult = await this.db.query<{
      id: string;
      cotizacion_id: string;
      producto_id: number;
      codigo: string;
      nombre: string;
      marca: string | null;
      modelo: string | null;
      stock: number | null;
      precio_base: string;
      oferta: string | null;
      precio_final: string;
      oferta_aplicada: boolean;
      cantidad: string;
      subtotal: string;
      created_at: Date;
    }>(
      `SELECT id, cotizacion_id, producto_id, codigo, nombre, marca, modelo, stock,
              precio_base::text, oferta::text, precio_final::text,
              oferta_aplicada, cantidad::text, subtotal::text, created_at
       FROM cotizacion_items WHERE cotizacion_id = $1`,
      [id],
    );

    const mappedItems: CotizacionItem[] = itemsResult.rows.map((r) => ({
      id: r.id,
      cotizacionId: r.cotizacion_id,
      productoId: r.producto_id,
      codigo: r.codigo,
      nombre: r.nombre,
      marca: r.marca,
      modelo: r.modelo,
      stock: r.stock,
      precioBase: parseFloat(r.precio_base),
      oferta: r.oferta != null ? parseFloat(r.oferta) : null,
      precioFinal: parseFloat(r.precio_final),
      ofertaAplicada: r.oferta_aplicada,
      cantidad: parseFloat(r.cantidad),
      subtotal: parseFloat(r.subtotal),
      creadoEn: new Date(r.created_at),
    }));

    return {
      id: c.id,
      companyId: c.company_id,
      numeroPedido: c.numero_pedido,
      fechaEmision: c.fecha_emision,
      estado: c.estado as 'draft' | 'confirmada' | 'cancelada',
      comentarioCliente: c.comentario_cliente,
      companyName: c.company_name,
      companyLogoUrl: c.company_logo_url,
      companyTagline: c.company_tagline,
      companyAddress: c.company_address,
      companyIsOnline: c.company_is_online,
      companyEmail: c.company_email,
      companyPhone: c.company_phone,
      items: mappedItems,
      total: mappedItems.reduce((sum, r) => sum + r.subtotal, 0),
      creadoPor: c.created_by,
      creadoEn: new Date(c.created_at),
      actualizadoEn: new Date(c.updated_at),
    };
  }

  /**
   * CF-03 / FR-011: genera enlace wa.me con mensaje prellenado.
   * El teléfono se toma del snapshot de la empresa (companyPhone).
   * Solo cotizaciones en estado 'confirmada' pueden compartirse.
   * El adjunto del PDF es manual por el usuario.
   */
  async generarLinkWhatsApp(
    id: string,
    companyId: string,
    userId: string,
  ): Promise<{ url: string }> {
    // CF-03: obtener cotización — valida companyId (lanza QUOTE_NOT_FOUND si no pertenece)
    const cotizacion = await this.obtenerPorId(id, companyId);

    // CF-03: solo cotizaciones confirmadas son compartibles
    if (cotizacion.estado !== 'confirmada') {
      throw new AppError(
        422,
        'QUOTE_INVALID_STATE',
        `Solo se pueden compartir cotizaciones confirmadas (estado actual: ${cotizacion.estado}).`,
      );
    }

    const url = buildWhatsAppLink({
      telefono: cotizacion.companyPhone ?? '',
      numeroPedido: cotizacion.numeroPedido,
      companyName: cotizacion.companyName,
    });

    // NFR-005: trazabilidad operativa — fuera de transacción
    void this.auditLog.registrar({
      event: 'quote_whatsapp_link_generated',
      companyId,
      quoteId: id,
      userId,
      timestamp: new Date(),
    });

    return { url };
  }

  // ─── Privado ────────────────────────────────────────────────────────────────

  /**
   * FR-008: obtiene el siguiente correlativo diario de forma atómica.
   * Usa UPSERT para evitar condición de carrera sin necesidad de SELECT FOR UPDATE.
   * La operación INSERT ... ON CONFLICT DO UPDATE es atómica en PostgreSQL.
   *
   * @param companyId UUID de la empresa
   * @param fechaISO  Fecha en formato 'YYYY-MM-DD' (zona horaria Lima)
   * @param client    Cliente de transacción activo
   */
  private async siguienteCorrelativo(
    companyId: string,
    fechaISO: string,
    client: PoolClient,
  ): Promise<number> {
    const result = await client.query<{ ultimo_numero: number }>(
      `INSERT INTO cotizacion_secuencias (company_id, fecha, ultimo_numero)
       VALUES ($1, $2::date, 1)
       ON CONFLICT (company_id, fecha)
       DO UPDATE SET ultimo_numero = cotizacion_secuencias.ultimo_numero + 1
       RETURNING ultimo_numero`,
      [companyId, fechaISO],
    );
    return result.rows[0].ultimo_numero;
  }
}
