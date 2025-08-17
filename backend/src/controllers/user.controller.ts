import { Request, Response } from 'express';
import User from '../models/User.model';
import bcrypt from 'bcryptjs';

// @desc    Get all users
// @route   GET /api/users
// @access  Private (Admin only)
export const getUsers = async (req: Request, res: Response) => {
  console.log('🔄 [USER] Obteniendo lista de usuarios...');
  console.log('📋 [USER] Parámetros de búsqueda:', req.query);
  
  try {
    const { 
      page = 1, 
      limit = 20, 
      role, 
      search,
      sortBy = 'username',
      sortOrder = 'asc'
    } = req.query;

    const query: any = {};

    // Filtro por rol
    if (role) {
      query.role = role;
      console.log(`🏷️ [USER] Filtro por rol: ${role}`);
    }

    // Búsqueda por texto
    if (search) {
      query.username = { $regex: search as string, $options: 'i' };
      console.log(`🔍 [USER] Búsqueda por texto: ${search}`);
    }

    // Configuración de ordenamiento
    const sortOptions: any = {};
    sortOptions[sortBy as string] = sortOrder === 'desc' ? -1 : 1;
    console.log(`📊 [USER] Ordenamiento: ${sortBy} ${sortOrder}`);

    const users = await User.find(query)
      .select('-password')
      .sort(sortOptions)
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit));

    const total = await User.countDocuments(query);

    console.log(`✅ [USER] Usuarios encontrados: ${users.length}/${total} (página ${page})`);

    res.json({
      users,
      pagination: {
        currentPage: Number(page),
        totalPages: Math.ceil(total / Number(limit)),
        totalItems: total,
        itemsPerPage: Number(limit)
      }
    });
  } catch (error: any) {
    console.error('❌ [USER] Error obteniendo usuarios:', error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Get single user
// @route   GET /api/users/:id
// @access  Private (Admin only)
export const getUser = async (req: Request, res: Response) => {
  const { id } = req.params;
  console.log(`🔄 [USER] Obteniendo usuario con ID: ${id}`);
  
  try {
    const user = await User.findById(id).select('-password');
    
    if (!user) {
      console.log(`❌ [USER] Usuario no encontrado: ${id}`);
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    console.log(`✅ [USER] Usuario encontrado: ${user.username}`);
    res.json(user);
  } catch (error: any) {
    console.error(`❌ [USER] Error obteniendo usuario ${id}:`, error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Create new user
// @route   POST /api/users
// @access  Private (Admin only)
export const createUser = async (req: Request, res: Response) => {
  console.log('🔄 [USER] Creando nuevo usuario...');
  console.log('📝 [USER] Datos del usuario:', { ...req.body, password: req.body.password ? '***' : 'no password' });
  
  try {
    const { username, password, role } = req.body;

    // Verificar si el usuario ya existe
    const existingUser = await User.findOne({ username });
    if (existingUser) {
      console.log(`❌ [USER] Usuario ya existe: ${username}`);
      return res.status(400).json({ message: 'El nombre de usuario ya existe' });
    }

    const user = new User({
      username,
      password,
      role
    });

    await user.save();
    console.log(`✅ [USER] Usuario creado exitosamente: ${user.username} (ID: ${user._id})`);

    // Retornar usuario sin contraseña
    const userResponse = user.toObject();
    delete userResponse.password;

    res.status(201).json(userResponse);
  } catch (error: any) {
    console.error('❌ [USER] Error creando usuario:', error.message);
    if (error.name === 'ValidationError') {
      console.log('⚠️ [USER] Errores de validación:', error.errors);
      return res.status(400).json({ message: 'Datos de usuario inválidos', errors: error.errors });
    }
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Update user
// @route   PUT /api/users/:id
// @access  Private (Admin only)
export const updateUser = async (req: Request, res: Response) => {
  const { id } = req.params;
  console.log(`🔄 [USER] Actualizando usuario con ID: ${id}`);
  console.log('📝 [USER] Datos de actualización:', { ...req.body, password: req.body.password ? '***' : 'no password' });
  
  try {
    const { username, password, role } = req.body;

    // Verificar si el username ya existe en otro usuario
    if (username) {
      const existingUser = await User.findOne({ username, _id: { $ne: id } });
      if (existingUser) {
        console.log(`❌ [USER] Usuario ya existe: ${username}`);
        return res.status(400).json({ message: 'El nombre de usuario ya existe' });
      }
    }

    const updateData: any = { username, role };
    
    // Solo actualizar contraseña si se proporciona
    if (password) {
      updateData.password = password;
    }

    const user = await User.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!user) {
      console.log(`❌ [USER] Usuario no encontrado para actualizar: ${id}`);
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    console.log(`✅ [USER] Usuario actualizado exitosamente: ${user.username}`);

    // Retornar usuario sin contraseña
    const userResponse = user.toObject();
    delete userResponse.password;

    res.json(userResponse);
  } catch (error: any) {
    console.error(`❌ [USER] Error actualizando usuario ${id}:`, error.message);
    if (error.name === 'ValidationError') {
      console.log('⚠️ [USER] Errores de validación:', error.errors);
      return res.status(400).json({ message: 'Datos de usuario inválidos', errors: error.errors });
    }
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Delete user
// @route   DELETE /api/users/:id
// @access  Private (Admin only)
export const deleteUser = async (req: Request, res: Response) => {
  const { id } = req.params;
  console.log(`🔄 [USER] Eliminando usuario con ID: ${id}`);
  
  try {
    // No permitir eliminar el usuario admin principal
    const user = await User.findById(id);
    if (!user) {
      console.log(`❌ [USER] Usuario no encontrado para eliminar: ${id}`);
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    if (user.username === 'admin') {
      console.log(`❌ [USER] No se puede eliminar el usuario admin principal`);
      return res.status(400).json({ message: 'No se puede eliminar el usuario administrador principal' });
    }

    await User.findByIdAndDelete(id);
    console.log(`✅ [USER] Usuario eliminado exitosamente: ${user.username}`);

    res.json({ message: 'Usuario eliminado correctamente' });
  } catch (error: any) {
    console.error(`❌ [USER] Error eliminando usuario ${id}:`, error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Change user password
// @route   PATCH /api/users/:id/password
// @access  Private (Admin only)
export const changeUserPassword = async (req: Request, res: Response) => {
  const { id } = req.params;
  const { newPassword } = req.body;
  console.log(`🔄 [USER] Cambiando contraseña del usuario: ${id}`);
  
  try {
    if (!newPassword) {
      console.log(`❌ [USER] No se proporcionó nueva contraseña`);
      return res.status(400).json({ message: 'Se requiere nueva contraseña' });
    }

    const user = await User.findById(id);
    if (!user) {
      console.log(`❌ [USER] Usuario no encontrado para cambiar contraseña: ${id}`);
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    user.password = newPassword;
    await user.save();
    console.log(`✅ [USER] Contraseña cambiada exitosamente para: ${user.username}`);

    res.json({ message: 'Contraseña cambiada correctamente' });
  } catch (error: any) {
    console.error(`❌ [USER] Error cambiando contraseña del usuario ${id}:`, error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
}; 