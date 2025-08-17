import express from 'express';
import { auth } from '../middleware/auth.middleware';
import {
  createSale,
  getSales,
  getSale,
  updateSaleStatus,
  getSalesStats,
  getSalesBySeller
} from '../controllers/sale.controller';

const router = express.Router();

// Aplicar middleware de autenticación a todas las rutas
router.use(auth);

// POST /api/sales - Crear nueva venta
router.post('/', createSale);

// GET /api/sales - Obtener todas las ventas
router.get('/', getSales);

// GET /api/sales/stats - Obtener estadísticas de ventas
router.get('/stats', getSalesStats);

// GET /api/sales/seller/:sellerId - Obtener ventas por vendedor
router.get('/seller/:sellerId', getSalesBySeller);

// GET /api/sales/:id - Obtener venta específica
router.get('/:id', getSale);

// PATCH /api/sales/:id/status - Actualizar estado de venta
router.patch('/:id/status', updateSaleStatus);

export default router; 