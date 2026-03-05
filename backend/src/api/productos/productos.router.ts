import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { requireTenantContext } from '../../middleware/tenant.js';
import type { ProductsReadService } from '../../services/productos-read.service.js';
import { createProductosHandlers } from './productos.controller.js';

export function createProductosRouter(service: ProductsReadService): Router {
  const router = Router();
  const { getProductosCotizador } = createProductosHandlers(service);

  router.use(requireAuth, requireTenantContext);

  // GET /api/productos/cotizador?q=&categoriaId=&subcategoriaId=&limit=&offset=
  router.get('/cotizador', getProductosCotizador);

  return router;
}
