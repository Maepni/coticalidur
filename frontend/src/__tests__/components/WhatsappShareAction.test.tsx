// Tests de WhatsappShareAction — FR-011 / CF-03
// El teléfono viene del snapshot de empresa; el componente no pide teléfono al usuario.

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WhatsappShareAction } from '../../components/acciones/WhatsappShareAction';

// ─── Mock del módulo API ──────────────────────────────────────────────────────

vi.mock('../../api/cotizaciones.api', () => ({
  getWhatsAppLink: vi.fn(),
}));

import { getWhatsAppLink } from '../../api/cotizaciones.api';
const mockGetWhatsAppLink = vi.mocked(getWhatsAppLink);

// ─── Setup ────────────────────────────────────────────────────────────────────

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('open', vi.fn());
});

// ─── Renderizado inicial ──────────────────────────────────────────────────────

describe('WhatsappShareAction — renderizado', () => {
  it('muestra el botón de compartir', () => {
    render(<WhatsappShareAction cotizacionId="cot-001" />);
    expect(screen.getByRole('button', { name: /compartir por whatsapp/i })).toBeInTheDocument();
  });

  it('el botón está habilitado por defecto', () => {
    render(<WhatsappShareAction cotizacionId="cot-001" />);
    expect(screen.getByRole('button', { name: /compartir por whatsapp/i })).not.toBeDisabled();
  });

  it('no muestra campo de teléfono', () => {
    render(<WhatsappShareAction cotizacionId="cot-001" />);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('muestra instrucción de adjunto manual cuando se provee numeroPedido', () => {
    render(<WhatsappShareAction cotizacionId="cot-001" numeroPedido="COT-20260304-0001" />);
    // CA-CF-03: flujo mantiene adjunto manual del PDF
    expect(screen.getByText(/adjunta el pdf manualmente/i)).toBeInTheDocument();
  });

  it('muestra el numeroPedido en la instrucción de adjunto', () => {
    render(<WhatsappShareAction cotizacionId="cot-001" numeroPedido="COT-20260304-0001" />);
    expect(screen.getByText(/COT-20260304-0001/)).toBeInTheDocument();
  });

  it('no muestra instrucción de adjunto cuando no se provee numeroPedido', () => {
    render(<WhatsappShareAction cotizacionId="cot-001" />);
    expect(screen.queryByText(/adjunta el pdf manualmente/i)).not.toBeInTheDocument();
  });
});

// ─── Flujo exitoso — CA-CF-03 ────────────────────────────────────────────────

describe('WhatsappShareAction — flujo exitoso (CA-CF-03)', () => {
  it('llama a getWhatsAppLink solo con cotizacionId', async () => {
    const user = userEvent.setup();
    mockGetWhatsAppLink.mockResolvedValueOnce({ url: 'https://wa.me/51999111222?text=Hola' });

    render(<WhatsappShareAction cotizacionId="cot-wa-001" />);
    await user.click(screen.getByRole('button', { name: /compartir por whatsapp/i }));

    expect(mockGetWhatsAppLink).toHaveBeenCalledWith('cot-wa-001');
    expect(mockGetWhatsAppLink).toHaveBeenCalledTimes(1);
  });

  it('abre la URL en nueva pestaña con noopener,noreferrer (CA-CF-03)', async () => {
    const user = userEvent.setup();
    const waUrl = 'https://wa.me/51999111222?text=Hola%20cotizaci%C3%B3n';
    mockGetWhatsAppLink.mockResolvedValueOnce({ url: waUrl });

    render(<WhatsappShareAction cotizacionId="cot-wa-001" />);
    await user.click(screen.getByRole('button', { name: /compartir por whatsapp/i }));

    await waitFor(() => {
      expect(window.open).toHaveBeenCalledWith(waUrl, '_blank', 'noopener,noreferrer');
    });
  });

  it('no muestra error tras compartir exitosamente', async () => {
    const user = userEvent.setup();
    mockGetWhatsAppLink.mockResolvedValueOnce({ url: 'https://wa.me/51999111222?text=Hola' });

    render(<WhatsappShareAction cotizacionId="cot-wa-001" />);
    await user.click(screen.getByRole('button', { name: /compartir por whatsapp/i }));

    await waitFor(() => {
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });
});

// ─── Flujo de error ───────────────────────────────────────────────────────────

describe('WhatsappShareAction — manejo de errores', () => {
  it('muestra mensaje de error cuando la API falla', async () => {
    const user = userEvent.setup();
    mockGetWhatsAppLink.mockRejectedValueOnce(new Error('Error al generar link'));

    render(<WhatsappShareAction cotizacionId="cot-wa-001" />);
    await user.click(screen.getByRole('button', { name: /compartir por whatsapp/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Error al generar link');
    });
  });

  it('no llama a window.open cuando la API falla', async () => {
    const user = userEvent.setup();
    mockGetWhatsAppLink.mockRejectedValueOnce(new Error('Error'));

    render(<WhatsappShareAction cotizacionId="cot-wa-001" />);
    await user.click(screen.getByRole('button', { name: /compartir por whatsapp/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });
    expect(window.open).not.toHaveBeenCalled();
  });

  it('rehabilita el botón después de un error', async () => {
    const user = userEvent.setup();
    mockGetWhatsAppLink.mockRejectedValueOnce(new Error('Error'));

    render(<WhatsappShareAction cotizacionId="cot-wa-001" />);
    await user.click(screen.getByRole('button', { name: /compartir por whatsapp/i }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /compartir por whatsapp/i })).not.toBeDisabled();
    });
  });
});
