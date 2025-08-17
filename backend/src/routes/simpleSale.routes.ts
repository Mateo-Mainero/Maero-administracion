import express from 'express';
import {
  getSales,
  getSale,
  createSale,
  updateSale,
  deleteSale,
  getSalesStats,
} from '../controllers/simpleSale.controller';
import { auth } from '../middleware/auth.middleware';

const router = express.Router();

// Todas las rutas requieren autenticación
router.use(auth);

// GET /api/simple-sales - Obtener todas las ventas
router.get('/', getSales);

// GET /api/simple-sales/stats/summary - Obtener estadísticas de ventas
router.get('/stats/summary', getSalesStats);

// GET /api/simple-sales/:id - Obtener una venta específica
router.get('/:id', getSale);

// POST /api/simple-sales - Crear una nueva venta
router.post('/', createSale);

// PUT /api/simple-sales/:id - Actualizar una venta
router.put('/:id', updateSale);

// DELETE /api/simple-sales/:id - Eliminar una venta
router.delete('/:id', deleteSale);

export default router;
