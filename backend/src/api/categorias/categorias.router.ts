import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { requireTenantContext } from '../../middleware/tenant.js';
import type { CategoriasService } from '../../services/categorias.service.js';
import { createCategoriasHandlers } from './categorias.controller.js';

export function createCategoriasRouter(service: CategoriasService): Router {
  const router = Router();
  const { getCategorias, getSubcategorias } = createCategoriasHandlers(service);

  router.use(requireAuth, requireTenantContext);

  // GET /api/categorias
  router.get('/', getCategorias);

  // GET /api/categorias/subcategorias?categoriaId=
  router.get('/subcategorias', getSubcategorias);

  return router;
}
