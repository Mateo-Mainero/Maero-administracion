import express from 'express';
import { auth } from '../middleware/auth.middleware';
import {
  getDashboardSummary,
  getSalesReport,
  getClientReport
} from '../controllers/report.controller';

const router = express.Router();

// Aplicar middleware de autenticación a todas las rutas
router.use(auth);

// GET /api/reports/dashboard - Resumen del dashboard
router.get('/dashboard', getDashboardSummary);

// GET /api/reports/sales - Reporte de ventas
router.get('/sales', getSalesReport);

// GET /api/reports/clients - Reporte de clientes
router.get('/clients', getClientReport);

export default router; 