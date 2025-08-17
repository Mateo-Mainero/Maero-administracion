import express from 'express';
import { auth, adminAuth } from '../middleware/auth.middleware';
import {
  getClients,
  getClient,
  createClient,
  updateClient,
  deleteClient,
  getZones
} from '../controllers/client.controller';

const router = express.Router();

// Aplicar middleware de autenticación a todas las rutas
router.use(auth);

// GET /api/clients - Obtener todos los clientes
router.get('/', getClients);

// GET /api/clients/zones - Obtener zonas
router.get('/zones', getZones);

// GET /api/clients/:id - Obtener cliente específico
router.get('/:id', getClient);

// POST /api/clients - Crear nuevo cliente
router.post('/', createClient);

// PUT /api/clients/:id - Actualizar cliente
router.put('/:id', updateClient);

// DELETE /api/clients/:id - Eliminar cliente (solo admin)
router.delete('/:id', adminAuth, deleteClient);

export default router; 