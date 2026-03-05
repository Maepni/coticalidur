// AuditLogService — trazabilidad operativa
// Ref: NFR-005, spec técnica §10

export type EventoAuditoria =
  | 'quote_created'
  | 'quote_updated'
  | 'quote_pdf_exported'
  | 'quote_whatsapp_link_generated';

export interface AuditLogEntry {
  event: EventoAuditoria;
  companyId: string;
  quoteId: string;
  userId: string;
  correlationId?: string;
  timestamp: Date;
  meta?: Record<string, unknown>;
}

export class AuditLogService {
  /**
   * Registra un evento de auditoría.
   * TODO (Fase 1): implementar persistencia en tabla audit_logs o envío a logging service.
   * Por ahora escribe a stdout estructurado (pino).
   */
  async registrar(entry: AuditLogEntry): Promise<void> {
    console.log(JSON.stringify({ ...entry, timestamp: entry.timestamp.toISOString() }));
  }
}
