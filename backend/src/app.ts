// Punto de entrada del servidor Express
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config/env.js';
import { pool } from './db/client.js';
import { errorHandler } from './middleware/error-handler.js';
import { ProductsReadService } from './services/productos-read.service.js';
import { CategoriasService } from './services/categorias.service.js';
import { QuotationService } from './services/cotizacion.service.js';
import { QuotationPdfService } from './services/cotizacion-pdf.service.js';
import { AuditLogService } from './services/audit-log.service.js';
import { createProductosRouter } from './api/productos/productos.router.js';
import { createCategoriasRouter } from './api/categorias/categorias.router.js';
import { createCotizacionesRouter } from './api/cotizaciones/cotizacion.router.js';

const app = express();

// Seguridad y parsing
app.use(helmet());
app.use(cors({ origin: config.corsOrigin }));
app.use(express.json());

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'cotigo-backend', env: config.nodeEnv });
});

// Servicios (DI manual — pool inyectado)
const productsReadService = new ProductsReadService(pool);
const categoriasService = new CategoriasService(pool);
const auditLogService = new AuditLogService();
const quotationService = new QuotationService(pool, auditLogService);
const pdfService = new QuotationPdfService();

// Rutas
app.use('/api/cotizaciones', createCotizacionesRouter(quotationService, pdfService));
app.use('/api/productos', createProductosRouter(productsReadService));
app.use('/api/categorias', createCategoriasRouter(categoriasService));

// Manejo de errores (debe ir al final)
app.use(errorHandler);

app.listen(config.port, () => {
  console.log(`[cotigo-backend] Servidor iniciado en puerto ${config.port} (${config.nodeEnv})`);
});

export default app;
