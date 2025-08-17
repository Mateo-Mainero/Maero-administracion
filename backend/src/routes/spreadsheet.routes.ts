import express from 'express';
import { auth, adminAuth } from '../middleware/auth.middleware';
import upload from '../middleware/upload.middleware';
import {
  uploadSpreadsheet,
  getSpreadsheets,
  getSpreadsheet,
  downloadSpreadsheet,
  updateSpreadsheet,
  deleteSpreadsheet,
  getCategories
} from '../controllers/spreadsheet.controller';

const router = express.Router();

// Aplicar middleware de autenticación a todas las rutas
router.use(auth);

// GET /api/spreadsheets - Obtener todas las planillas
router.get('/', getSpreadsheets);

// GET /api/spreadsheets/categories - Obtener categorías
router.get('/categories', getCategories);

// GET /api/spreadsheets/:id - Obtener planilla específica
router.get('/:id', getSpreadsheet);

// GET /api/spreadsheets/:id/download - Descargar archivo de planilla
router.get('/:id/download', downloadSpreadsheet);

// POST /api/spreadsheets/upload - Subir nueva planilla
router.post('/upload', upload.single('spreadsheet'), uploadSpreadsheet);

// PUT /api/spreadsheets/:id - Actualizar planilla (solo admin)
router.put('/:id', adminAuth, updateSpreadsheet);

// DELETE /api/spreadsheets/:id - Eliminar planilla (solo admin)
router.delete('/:id', adminAuth, deleteSpreadsheet);

export default router; 