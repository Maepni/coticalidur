// Numeración de cotizaciones — FR-008
// Formato: COT-YYYYMMDD-0001 (correlativo diario por empresa, zona horaria America/Lima)

import { formatInTimeZone } from 'date-fns-tz';

export const ZONA_HORARIA_OFICIAL = 'America/Lima';

/**
 * Formatea la fecha actual en zona horaria America/Lima como YYYYMMDD.
 */
export function obtenerFechaLima(ahora: Date = new Date()): string {
  return formatInTimeZone(ahora, ZONA_HORARIA_OFICIAL, 'yyyyMMdd');
}

/**
 * Construye el número de pedido a partir de fecha y correlativo.
 * Ejemplo: buildNumeroPedido('20260302', 7) → 'COT-20260302-0007'
 */
export function buildNumeroPedido(fechaYYYYMMDD: string, correlativo: number): string {
  const correlativoFormateado = String(correlativo).padStart(4, '0');
  return `COT-${fechaYYYYMMDD}-${correlativoFormateado}`;
}

/**
 * Devuelve la fecha actual en zona horaria America/Lima con formato ISO: 'YYYY-MM-DD'.
 * Se usa para el campo DATE en BD (cotizaciones.fecha_emision, cotizacion_secuencias.fecha).
 */
export function obtenerFechaEmisionLima(ahora: Date = new Date()): string {
  return formatInTimeZone(ahora, ZONA_HORARIA_OFICIAL, 'yyyy-MM-dd');
}
