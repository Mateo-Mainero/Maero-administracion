import { Request, Response } from 'express';
import Spreadsheet from '../models/Spreadsheet.model';
import fs from 'fs';
import path from 'path';

// Extender Request para incluir el archivo
interface MulterRequest extends Request {
  file?: Express.Multer.File;
}

// @desc    Upload new spreadsheet
// @route   POST /api/spreadsheets/upload
// @access  Private
export const uploadSpreadsheet = async (req: MulterRequest, res: Response) => {
  console.log('📄 [SPREADSHEET] Subiendo nueva planilla...');
  console.log('📝 [SPREADSHEET] Datos de la planilla:', req.body);
  
  try {
    const { name, description, category } = req.body;
    
    if (!req.file) {
      console.log('❌ [SPREADSHEET] No se proporcionó archivo');
      return res.status(400).json({ message: 'No se proporcionó archivo' });
    }

    console.log(`📁 [SPREADSHEET] Archivo recibido: ${req.file.originalname}`);

    const spreadsheet = new Spreadsheet({
      name,
      description,
      filePath: req.file.path,
      originalFileName: req.file.originalname,
      uploadedBy: (req as any).user.id,
      category: category || 'ventas'
    });

    await spreadsheet.save();
    console.log(`✅ [SPREADSHEET] Planilla subida exitosamente: ${name} (ID: ${spreadsheet._id})`);

    res.status(201).json(spreadsheet);
  } catch (error: any) {
    console.error('❌ [SPREADSHEET] Error subiendo planilla:', error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Get all spreadsheets
// @route   GET /api/spreadsheets
// @access  Private
export const getSpreadsheets = async (req: Request, res: Response) => {
  console.log('🔄 [SPREADSHEET] Obteniendo lista de planillas...');
  console.log('📋 [SPREADSHEET] Parámetros de búsqueda:', req.query);
  
  try {
    const { 
      page = 1, 
      limit = 20, 
      category, 
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const query: any = { isActive: true };

    // Filtro por categoría
    if (category) {
      query.category = category;
      console.log(`🏷️ [SPREADSHEET] Filtro por categoría: ${category}`);
    }

    // Búsqueda por texto
    if (search) {
      query.$text = { $search: search as string };
      console.log(`🔍 [SPREADSHEET] Búsqueda por texto: ${search}`);
    }

    // Configuración de ordenamiento
    const sortOptions: any = {};
    sortOptions[sortBy as string] = sortOrder === 'desc' ? -1 : 1;
    console.log(`📊 [SPREADSHEET] Ordenamiento: ${sortBy} ${sortOrder}`);

    const spreadsheets = await Spreadsheet.find(query)
      .populate('uploadedBy', 'username')
      .sort(sortOptions)
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit));

    const total = await Spreadsheet.countDocuments(query);

    console.log(`✅ [SPREADSHEET] Planillas encontradas: ${spreadsheets.length}/${total} (página ${page})`);

    res.json({
      spreadsheets,
      pagination: {
        currentPage: Number(page),
        totalPages: Math.ceil(total / Number(limit)),
        totalItems: total,
        itemsPerPage: Number(limit)
      }
    });
  } catch (error: any) {
    console.error('❌ [SPREADSHEET] Error obteniendo planillas:', error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Get single spreadsheet
// @route   GET /api/spreadsheets/:id
// @access  Private
export const getSpreadsheet = async (req: Request, res: Response) => {
  const { id } = req.params;
  console.log(`🔄 [SPREADSHEET] Obteniendo planilla con ID: ${id}`);
  
  try {
    const spreadsheet = await Spreadsheet.findById(id)
      .populate('uploadedBy', 'username');
    
    if (!spreadsheet) {
      console.log(`❌ [SPREADSHEET] Planilla no encontrada: ${id}`);
      return res.status(404).json({ message: 'Planilla no encontrada' });
    }

    console.log(`✅ [SPREADSHEET] Planilla encontrada: ${spreadsheet.name}`);
    res.json(spreadsheet);
  } catch (error: any) {
    console.error(`❌ [SPREADSHEET] Error obteniendo planilla ${id}:`, error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Download spreadsheet file
// @route   GET /api/spreadsheets/:id/download
// @access  Private
export const downloadSpreadsheet = async (req: Request, res: Response) => {
  const { id } = req.params;
  console.log(`📥 [SPREADSHEET] Descargando planilla con ID: ${id}`);
  
  try {
    const spreadsheet = await Spreadsheet.findById(id);
    
    if (!spreadsheet) {
      console.log(`❌ [SPREADSHEET] Planilla no encontrada para descarga: ${id}`);
      return res.status(404).json({ message: 'Planilla no encontrada' });
    }

    if (!fs.existsSync(spreadsheet.filePath)) {
      console.log(`❌ [SPREADSHEET] Archivo no encontrado en el sistema: ${spreadsheet.filePath}`);
      return res.status(404).json({ message: 'Archivo no encontrado' });
    }

    console.log(`✅ [SPREADSHEET] Descargando archivo: ${spreadsheet.originalFileName}`);
    
    res.download(spreadsheet.filePath, spreadsheet.originalFileName);
  } catch (error: any) {
    console.error(`❌ [SPREADSHEET] Error descargando planilla ${id}:`, error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Update spreadsheet
// @route   PUT /api/spreadsheets/:id
// @access  Private (Admin only)
export const updateSpreadsheet = async (req: Request, res: Response) => {
  const { id } = req.params;
  console.log(`🔄 [SPREADSHEET] Actualizando planilla con ID: ${id}`);
  console.log('📝 [SPREADSHEET] Datos de actualización:', req.body);
  
  try {
    const { name, description, category, isActive } = req.body;

    const spreadsheet = await Spreadsheet.findByIdAndUpdate(
      id,
      { name, description, category, isActive },
      { new: true, runValidators: true }
    );

    if (!spreadsheet) {
      console.log(`❌ [SPREADSHEET] Planilla no encontrada para actualizar: ${id}`);
      return res.status(404).json({ message: 'Planilla no encontrada' });
    }

    console.log(`✅ [SPREADSHEET] Planilla actualizada exitosamente: ${spreadsheet.name}`);
    res.json(spreadsheet);
  } catch (error: any) {
    console.error(`❌ [SPREADSHEET] Error actualizando planilla ${id}:`, error.message);
    if (error.name === 'ValidationError') {
      console.log('⚠️ [SPREADSHEET] Errores de validación:', error.errors);
      return res.status(400).json({ message: 'Datos de planilla inválidos', errors: error.errors });
    }
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Delete spreadsheet (soft delete)
// @route   DELETE /api/spreadsheets/:id
// @access  Private (Admin only)
export const deleteSpreadsheet = async (req: Request, res: Response) => {
  const { id } = req.params;
  console.log(`🔄 [SPREADSHEET] Eliminando planilla con ID: ${id}`);
  
  try {
    const spreadsheet = await Spreadsheet.findByIdAndUpdate(
      id,
      { isActive: false },
      { new: true }
    );

    if (!spreadsheet) {
      console.log(`❌ [SPREADSHEET] Planilla no encontrada para eliminar: ${id}`);
      return res.status(404).json({ message: 'Planilla no encontrada' });
    }

    console.log(`✅ [SPREADSHEET] Planilla eliminada (soft delete): ${spreadsheet.name}`);
    res.json({ message: 'Planilla eliminada correctamente' });
  } catch (error: any) {
    console.error(`❌ [SPREADSHEET] Error eliminando planilla ${id}:`, error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Get spreadsheet categories
// @route   GET /api/spreadsheets/categories
// @access  Private
export const getCategories = async (req: Request, res: Response) => {
  console.log('🔄 [SPREADSHEET] Obteniendo categorías de planillas...');
  
  try {
    const categories = await Spreadsheet.distinct('category', { isActive: true });
    console.log(`✅ [SPREADSHEET] Categorías encontradas: ${categories.length}`, categories);
    res.json(categories);
  } catch (error: any) {
    console.error('❌ [SPREADSHEET] Error obteniendo categorías:', error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
}; 