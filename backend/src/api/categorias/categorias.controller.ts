// Controlador de categorías y subcategorías (para filtros del catálogo)
// Ref: FR-002

import { Request, Response, NextFunction } from 'express';
import type { CategoriasService } from '../../services/categorias.service.js';

export function createCategoriasHandlers(service: CategoriasService) {
  return {
    async getCategorias(_req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const categorias = await service.listarCategorias();
        res.json(categorias);
      } catch (err) {
        next(err);
      }
    },

    async getSubcategorias(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const categoriaId =
          typeof req.query['categoriaId'] === 'string'
            ? parseInt(req.query['categoriaId'], 10)
            : undefined;

        const subcategorias = await service.listarSubcategorias(categoriaId);
        res.json(subcategorias);
      } catch (err) {
        next(err);
      }
    },
  };
}
