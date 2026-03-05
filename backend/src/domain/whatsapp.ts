// Contrato funcional WhatsApp — CF-03 / FR-011
// Genera enlace wa.me con mensaje prellenado. El adjunto PDF es manual.

export interface BuildWhatsAppLinkParams {
  telefono: string;
  numeroPedido: string;
  companyName: string;
}

/**
 * Construye URL wa.me con mensaje base prellenado.
 * Ref spec §7: "Hola, te compartimos la cotización {numeroPedido} de {companyName}."
 */
export function buildWhatsAppLink(params: BuildWhatsAppLinkParams): string {
  const { telefono, numeroPedido, companyName } = params;
  const mensaje = `Hola, te compartimos la cotización ${numeroPedido} de ${companyName}.`;
  const mensajeCodificado = encodeURIComponent(mensaje);
  // Normalizar teléfono: quitar espacios, guiones, paréntesis
  const telefonoLimpio = telefono.replace(/[\s\-().+]/g, '');
  return `https://wa.me/${telefonoLimpio}?text=${mensajeCodificado}`;
}
