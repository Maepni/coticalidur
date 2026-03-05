// QuotationPdfService — generación de PDF de cotización
// Ref: spec funcional CF-02, FR-010, NFR-001
//
// Arquitectura:
//   buildPdfContent()  — función pura, testable sin PDF
//   QuotationPdfService.generar() — orquesta buildPdfContent + renderPdf
//   renderPdf()        — convierte ContenidoPdf a Buffer via PDFKit

import PDFDocument from 'pdfkit';
import type { Cotizacion } from '../types/cotizacion.js';

// ─── Constantes de layout (A4) ────────────────────────────────────────────────

const MARGIN = 50;
const PAGE_W = 595.28; // A4 ancho en puntos tipográficos
const PAGE_H = 841.89; // A4 alto  en puntos tipográficos
const CONTENT_W = PAGE_W - 2 * MARGIN; // 495.28 pt

// Tabla de productos: 7 columnas que suman CONTENT_W
// Código | Nombre | Marca | Modelo | Cant. | P.Final | Subtotal
const COL_W   = [65, 130, 55, 55, 40, 75, 75] as const;
const COL_HDR = ['Código', 'Nombre', 'Marca', 'Modelo', 'Cant.', 'P. Final', 'Subtotal'] as const;
const COL_ALN = ['left', 'left', 'left', 'left', 'right', 'right', 'right'] as const;

const ROW_H        = 18; // altura de fila de datos
const HDR_ROW_H    = 20; // altura de fila de encabezado de tabla
const FOOTER_RSV   = 140; // espacio mínimo reservado para el pie de página

// ─── Contratos de contenido (CF-02) ──────────────────────────────────────────

/** Estructura intermedia testable. Contiene todos los campos requeridos por CF-02. */
export interface ContenidoPdf {
  encabezado: {
    companyName: string;
    tagline: string | null;
    numeroPedido: string;
    fechaEmision: string; // YYYY-MM-DD
  };
  lineas: Array<{
    codigo: string;
    nombre: string;
    marca: string | null;
    modelo: string | null;
    cantidad: number;
    precioFinal: number;
    subtotal: number;
    /** true → mostrar indicador "Oferta aplicada" (spec §9.2) */
    ofertaAplicada: boolean;
  }>;
  total: number;
  pie: {
    comentarioCliente: string | null;
    email: string | null;
    telefono: string | null;
    /** null cuando empresa.es_comercio_online = true — FR-010 */
    direccion: string | null;
  };
}

/**
 * Construye el contenido del PDF a partir de una cotización.
 * Función pura: sin efectos secundarios, completamente testable.
 *
 * FR-010: `direccion` es null en el snapshot cuando es_comercio_online = true,
 * por lo que esta función simplemente lo traslada; no necesita evaluar la regla de negocio.
 */
export function buildPdfContent(cotizacion: Cotizacion): ContenidoPdf {
  return {
    encabezado: {
      companyName: cotizacion.companyName,
      tagline: cotizacion.companyTagline,
      numeroPedido: cotizacion.numeroPedido,
      fechaEmision: cotizacion.fechaEmision,
    },
    lineas: cotizacion.items.map((item) => ({
      codigo: item.codigo,
      nombre: item.nombre,
      marca: item.marca,
      modelo: item.modelo,
      cantidad: item.cantidad,
      precioFinal: item.precioFinal,
      subtotal: item.subtotal,
      ofertaAplicada: item.ofertaAplicada,
    })),
    total: cotizacion.total,
    pie: {
      comentarioCliente: cotizacion.comentarioCliente,
      email: cotizacion.companyEmail,     // CF-02: email de la empresa (opcional)
      telefono: cotizacion.companyPhone,  // CF-02: número de celular
      direccion: cotizacion.companyAddress, // null si es_comercio_online (FR-010)
    },
  };
}

// ─── Servicio ─────────────────────────────────────────────────────────────────

export class QuotationPdfService {
  /**
   * Genera el PDF de una cotización como Buffer.
   * CF-02: encabezado (empresa, tagline, N°, fecha), tabla de productos,
   *        pie (comentario, email, teléfono, dirección condicional).
   * NFR-001: objetivo <= 5 s para hasta 100 líneas.
   */
  async generar(cotizacion: Cotizacion): Promise<Buffer> {
    const contenido = buildPdfContent(cotizacion);
    return renderPdf(contenido);
  }
}

// ─── Renderizado ──────────────────────────────────────────────────────────────

function renderPdf(contenido: ContenidoPdf): Promise<Buffer> {
  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: MARGIN, autoFirstPage: true });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    try {
      renderEncabezado(doc, contenido.encabezado);
      const tableEnd = renderTablaProductos(doc, contenido.lineas);
      renderPie(doc, contenido.total, contenido.pie, tableEnd);
    } catch (err) {
      reject(err as Error);
      return;
    }

    doc.end();
  });
}

// ─── Sección: Encabezado (CF-02 §9.1) ────────────────────────────────────────

function renderEncabezado(doc: PDFKit.PDFDocument, enc: ContenidoPdf['encabezado']): void {
  // Empresa — nombre prominente
  doc
    .font('Helvetica-Bold')
    .fontSize(20)
    .fillColor('#1a1a1a')
    .text(enc.companyName, MARGIN, MARGIN, { width: CONTENT_W });

  // Tagline
  if (enc.tagline) {
    doc
      .font('Helvetica-Oblique')
      .fontSize(10)
      .fillColor('#666666')
      .text(enc.tagline, MARGIN, doc.y, { width: CONTENT_W })
      .fillColor('#1a1a1a');
  }

  doc.moveDown(0.4);

  // Número y fecha — bloque alineado a la derecha
  doc
    .font('Helvetica-Bold')
    .fontSize(9)
    .fillColor('#1a1a1a')
    .text(`COTIZACIÓN:  ${enc.numeroPedido}`, MARGIN, doc.y, {
      width: CONTENT_W,
      align: 'right',
    });

  doc
    .font('Helvetica')
    .fontSize(9)
    .text(`Fecha:  ${formatDate(enc.fechaEmision)}`, MARGIN, doc.y, {
      width: CONTENT_W,
      align: 'right',
    });

  // Nota: logo (logoUrl) se emite en Fase 4 via descarga desde Cloudinary/URL.
  // Por ahora el nombre de empresa es el identificador visual principal.

  doc.moveDown(0.6);

  // Separador
  const sepY = doc.y;
  doc
    .moveTo(MARGIN, sepY)
    .lineTo(PAGE_W - MARGIN, sepY)
    .lineWidth(1)
    .strokeColor('#cccccc')
    .stroke()
    .strokeColor('#000000');

  doc.moveDown(0.6);
}

// ─── Sección: Tabla de productos (CF-02 §9.2) ────────────────────────────────

function renderTablaProductos(
  doc: PDFKit.PDFDocument,
  lineas: ContenidoPdf['lineas'],
): number {
  let y = doc.y;
  const tableW = (COL_W as readonly number[]).reduce((a, b) => a + b, 0);

  // Encabezado de tabla
  y = drawTableHeader(doc, y, tableW);

  // Filas de datos
  for (let i = 0; i < lineas.length; i++) {
    const linea = lineas[i];

    // Desbordamiento de página: si no cabe la fila + lo que queda del footer
    const reserva = i === lineas.length - 1 ? ROW_H + FOOTER_RSV : ROW_H;
    if (y + reserva > PAGE_H - MARGIN) {
      doc.addPage();
      y = MARGIN;
      y = drawTableHeader(doc, y, tableW); // repetir encabezado en página nueva
    }

    // Fondo alternado para legibilidad (100 líneas — NFR-001 §9.2)
    if (i % 2 === 0) {
      doc
        .rect(MARGIN, y, tableW, ROW_H)
        .fill('#f7f7f7')
        .fillColor('#1a1a1a');
    }

    // Indicador de oferta en la columna "Nombre"
    const nombreCelda = linea.ofertaAplicada ? `${linea.nombre} ✦` : linea.nombre;

    const celdas: string[] = [
      linea.codigo,
      nombreCelda,
      linea.marca ?? '—',
      linea.modelo ?? '—',
      String(linea.cantidad),
      formatMoney(linea.precioFinal),
      formatMoney(linea.subtotal),
    ];

    drawTableRow(doc, celdas, MARGIN, y, false);

    // Borde inferior de fila
    doc
      .moveTo(MARGIN, y + ROW_H)
      .lineTo(MARGIN + tableW, y + ROW_H)
      .lineWidth(0.3)
      .strokeColor('#dddddd')
      .stroke()
      .strokeColor('#000000');

    y += ROW_H;
  }

  // Leyenda de oferta
  if (lineas.some((l) => l.ofertaAplicada)) {
    y += 6;
    doc
      .font('Helvetica-Oblique')
      .fontSize(7)
      .fillColor('#888888')
      .text('✦ Oferta aplicada', MARGIN, y)
      .fillColor('#1a1a1a');
    y = doc.y + 4;
  }

  return y;
}

function drawTableHeader(doc: PDFKit.PDFDocument, y: number, tableW: number): number {
  // Fondo de encabezado
  doc.rect(MARGIN, y, tableW, HDR_ROW_H).fill('#2c2c2c').fillColor('#ffffff');
  drawTableRow(doc, COL_HDR as unknown as string[], MARGIN, y, true);
  doc.fillColor('#1a1a1a');
  return y + HDR_ROW_H;
}

function drawTableRow(
  doc: PDFKit.PDFDocument,
  celdas: string[],
  startX: number,
  y: number,
  header: boolean,
): void {
  const height = header ? HDR_ROW_H : ROW_H;
  doc.font(header ? 'Helvetica-Bold' : 'Helvetica').fontSize(8);

  let cx = startX;
  for (let i = 0; i < celdas.length; i++) {
    doc.text(celdas[i], cx + 4, y + Math.floor((height - 8) / 2), {
      width: (COL_W[i] ?? 0) - 8,
      align: COL_ALN[i] ?? 'left',
      lineBreak: false,
      ellipsis: true,
    });
    cx += COL_W[i] ?? 0;
  }
}

// ─── Sección: Pie de página (CF-02 §9.3) ─────────────────────────────────────

function renderPie(
  doc: PDFKit.PDFDocument,
  total: number,
  pie: ContenidoPdf['pie'],
  tableEndY: number,
): void {
  let y = tableEndY + 12;

  // ¿Cabe el pie en la página actual?
  if (y + FOOTER_RSV > PAGE_H - MARGIN) {
    doc.addPage();
    y = MARGIN;
  }

  // Separador superior del pie
  doc
    .moveTo(MARGIN, y)
    .lineTo(PAGE_W - MARGIN, y)
    .lineWidth(1)
    .strokeColor('#cccccc')
    .stroke()
    .strokeColor('#000000');

  y += 10;

  // Total general
  doc
    .font('Helvetica-Bold')
    .fontSize(13)
    .fillColor('#1a1a1a')
    .text(`TOTAL:  ${formatMoney(total)}`, MARGIN, y, { width: CONTENT_W, align: 'right' });

  y = doc.y + 14;

  // Separador
  doc
    .moveTo(MARGIN, y)
    .lineTo(PAGE_W - MARGIN, y)
    .lineWidth(0.5)
    .strokeColor('#e0e0e0')
    .stroke()
    .strokeColor('#000000');

  y += 12;

  // Comentario del cliente — CF-02
  if (pie.comentarioCliente) {
    doc.font('Helvetica-Bold').fontSize(9).text('Comentario:', MARGIN, y);
    y = doc.y + 2;
    doc
      .font('Helvetica')
      .fontSize(9)
      .text(pie.comentarioCliente, MARGIN, y, { width: CONTENT_W });
    y = doc.y + 10;
  }

  // Email — CF-02 (solo si existe)
  if (pie.email) {
    doc.font('Helvetica').fontSize(9).text(`Email:  ${pie.email}`, MARGIN, y);
    y = doc.y + 5;
  }

  // Teléfono / celular — CF-02
  if (pie.telefono) {
    doc.font('Helvetica').fontSize(9).text(`Tel.:  ${pie.telefono}`, MARGIN, y);
    y = doc.y + 5;
  }

  // Dirección — FR-010: solo si no es null (es_comercio_online = false)
  if (pie.direccion) {
    doc
      .font('Helvetica')
      .fontSize(9)
      .text(`Dirección:  ${pie.direccion}`, MARGIN, y, { width: CONTENT_W });
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Formatea monto como "S/ 1,200.50" */
function formatMoney(n: number): string {
  return `S/ ${n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
}

/** Convierte '2026-03-02' → '02/03/2026' */
function formatDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
}
