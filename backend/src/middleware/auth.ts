// Middleware de identidad de empresa
// Modelo de despliegue: una instancia por cliente (clon); no hay login de usuario.
// COMPANY_ID se configura como variable de entorno en cada despliegue.

import { Request, Response, NextFunction } from 'express';
import { config } from '../config/env.js';

export interface AuthPayload {
  userId: string;
  companyId: string;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthPayload;
    }
  }
}

/**
 * Inyecta el companyId fijo del despliegue en req.auth.
 * No requiere token: cualquier visitante puede cotizar en esta instancia.
 * El companyId viene de la variable de entorno COMPANY_ID.
 */
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  req.auth = {
    companyId: config.companyId,
    userId: config.companyId, // instancia de un solo operador; userId = companyId
  };
  next();
}
