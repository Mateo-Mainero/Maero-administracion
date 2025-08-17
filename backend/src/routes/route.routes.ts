import express from 'express';
import { auth } from '../middleware/auth.middleware';
import {
  testRouteGeneration,
  getUserRoutes,
  getCurrentUserRoutes,
  getNavigationMenu
} from '../controllers/route.controller';

const router = express.Router();

// GET /api/routes/test - Prueba de generación de rutas (público)
router.get('/test', testRouteGeneration);

// Aplicar middleware de autenticación a las rutas protegidas
router.use(auth);

// GET /api/routes/current - Obtener rutas del usuario actual
router.get('/current', getCurrentUserRoutes);

// GET /api/routes/menu - Obtener menú de navegación del usuario actual
router.get('/menu', getNavigationMenu);

// GET /api/routes/user/:userId - Obtener rutas de un usuario específico
router.get('/user/:userId', getUserRoutes);

export default router; 