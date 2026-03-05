// Middleware de tenant (multi-instancia)
// NFR-003: prohibido usar company_id del body sin validar desde sesión.
// Extrae el companyId del token y lo expone en req.companyId.

import { Request, Response, NextFunction } from 'express';
import { AppError } from './error-handler.js';

declare global {
  namespace Express {
    interface Request {
      companyId?: string;
    }
  }
}

export function requireTenantContext(req: Request, _res: Response, next: NextFunction): void {
  if (!req.auth?.companyId) {
    return next(
      new AppError(400, 'TENANT_CONTEXT_REQUIRED', 'Debe seleccionar una empresa antes de cotizar'),
    );
  }
  req.companyId = req.auth.companyId;
  next();
}
