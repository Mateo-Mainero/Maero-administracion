import express from 'express';
import { auth, adminAuth } from '../middleware/auth.middleware';
import {
  getUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
  changeUserPassword
} from '../controllers/user.controller';

const router = express.Router();

// Aplicar middleware de autenticación a todas las rutas
router.use(auth);

// Aplicar middleware de admin a todas las rutas de usuarios
router.use(adminAuth);

// GET /api/users - Obtener todos los usuarios
router.get('/', getUsers);

// GET /api/users/:id - Obtener usuario específico
router.get('/:id', getUser);

// POST /api/users - Crear nuevo usuario
router.post('/', createUser);

// PUT /api/users/:id - Actualizar usuario
router.put('/:id', updateUser);

// DELETE /api/users/:id - Eliminar usuario
router.delete('/:id', deleteUser);

// PATCH /api/users/:id/password - Cambiar contraseña de usuario
router.patch('/:id/password', changeUserPassword);

export default router; 