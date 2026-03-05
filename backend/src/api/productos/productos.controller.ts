// Controlador de productos — patrón factory para inyección de dependencias
// Permite inyectar un servicio real o mock en tests.

import { Request, Response, NextFunction } from 'express';
import type { ProductsReadService } from '../../services/productos-read.service.js';

export function createProductosHandlers(service: ProductsReadService) {
  return {
    async getProductosCotizador(
      req: Request,
      res: Response,
      next: NextFunction,
    ): Promise<void> {
      try {
        const { q, categoriaId, subcategoriaId, limit = '20', offset = '0' } = req.query;
        const filtros = {
          q: typeof q === 'string' && q.trim() ? q.trim() : undefined,
          categoriaId:
            typeof categoriaId === 'string' && categoriaId
              ? parseInt(categoriaId, 10)
              : undefined,
          subcategoriaId:
            typeof subcategoriaId === 'string' && subcategoriaId
              ? parseInt(subcategoriaId, 10)
              : undefined,
          limit: parseInt(limit as string, 10),
          offset: parseInt(offset as string, 10),
        };

        const result = await service.listar(req.companyId!, filtros);
        res.json(result);
      } catch (err) {
        next(err);
      }
    },
  };
}
