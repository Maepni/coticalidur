// Contrato de tipos para Empresa (multi-tenancy)

export interface Empresa {
  id: string; // UUID
  nombre: string;
  logoUrl: string | null;
  tagline: string | null;
  email: string | null;
  telefono: string | null;
  direccion: string | null;
  /** FR-010: si true, la dirección NO se incluye en el PDF */
  esComercioOnline: boolean;
}
