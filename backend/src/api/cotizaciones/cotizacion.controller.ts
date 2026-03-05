// Controlador de cotizaciones — patrón factory para inyección de dependencias
// Ref: spec técnica §5.1 — Endpoints

import type { Request, Response, NextFunction } from 'express';
import type { QuotationService } from '../../services/cotizacion.service.js';
import type { QuotationPdfService } from '../../services/cotizacion-pdf.service.js';
import { createCotizacionSchema } from './cotizacion.schema.js';

export function createCotizacionHandlers(
  quotationService: QuotationService,
  pdfService: QuotationPdfService,
) {
  return {
    async createCotizacion(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const body = createCotizacionSchema.parse(req.body);
        const companyId = req.companyId!;
        const userId = req.auth!.userId;
        const cotizacion = await quotationService.crear(body, companyId, userId);
        res.status(201).json(cotizacion);
      } catch (err) {
        next(err);
      }
    },

    async getCotizacion(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const { id } = req.params;
        const cotizacion = await quotationService.obtenerPorId(id, req.companyId!);
        res.json(cotizacion);
      } catch (err) {
        next(err);
      }
    },

    /** GET /api/cotizaciones/:id/pdf — CF-02 */
    async getPdfCotizacion(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const { id } = req.params;
        const cotizacion = await quotationService.obtenerPorId(id, req.companyId!);
        const pdfBuffer = await pdfService.generar(cotizacion);
        res.set('Content-Type', 'application/pdf');
        res.set(
          'Content-Disposition',
          `attachment; filename="cotizacion-${cotizacion.numeroPedido}.pdf"`,
        );
        res.send(pdfBuffer);
      } catch (err) {
        next(err);
      }
    },

    /** GET /api/cotizaciones/:id/share/whatsapp-link — CF-03 / FR-011
     *  El teléfono proviene del snapshot de empresa (companyPhone). */
    async getWhatsAppLink(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const { id } = req.params;
        const result = await quotationService.generarLinkWhatsApp(
          id,
          req.companyId!,
          req.auth!.userId,
        );
        res.json(result);
      } catch (err) {
        next(err);
      }
    },
  };
}
