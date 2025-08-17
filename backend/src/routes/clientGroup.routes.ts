import express from 'express';
import {
  getClientGroups,
  getClientGroup,
  createClientGroup,
  updateClientGroup,
  deleteClientGroup,
  addClientToGroup,
  removeClientFromGroup,
  getGroupClients
} from '../controllers/clientGroup.controller';
import { auth } from '../middleware/auth.middleware';

const router = express.Router();

// Todas las rutas requieren autenticación
router.use(auth);

// GET /api/client-groups - Obtener todos los grupos
router.get('/', getClientGroups);

// GET /api/client-groups/:id - Obtener un grupo específico
router.get('/:id', getClientGroup);

// POST /api/client-groups - Crear un nuevo grupo
router.post('/', createClientGroup);

// PUT /api/client-groups/:id - Actualizar un grupo
router.put('/:id', updateClientGroup);

// DELETE /api/client-groups/:id - Eliminar un grupo (soft delete)
router.delete('/:id', deleteClientGroup);

// Client-Group Relationships
router.post('/:groupId/clients', addClientToGroup);
router.delete('/:groupId/clients/:clientId', removeClientFromGroup);
router.get('/:groupId/clients', getGroupClients);

export default router;
