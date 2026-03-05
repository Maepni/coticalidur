import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { requireTenantContext } from '../../middleware/tenant.js';
import type { QuotationService } from '../../services/cotizacion.service.js';
import type { QuotationPdfService } from '../../services/cotizacion-pdf.service.js';
import { createCotizacionHandlers } from './cotizacion.controller.js';

export function createCotizacionesRouter(
  quotationService: QuotationService,
  pdfService: QuotationPdfService,
): Router {
  const router = Router();
  const h = createCotizacionHandlers(quotationService, pdfService);

  // Todos los endpoints requieren auth + tenant
  router.use(requireAuth, requireTenantContext);

  router.post('/', h.createCotizacion);
  router.get('/:id', h.getCotizacion);
  router.get('/:id/pdf', h.getPdfCotizacion);         // CF-02
  router.get('/:id/share/whatsapp-link', h.getWhatsAppLink);

  return router;
}
