import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.model';

// Extender la interfaz Request para incluir el usuario
declare global {
  namespace Express {
    interface Request {
      user?: any;
    }
  }
}

export const auth = async (req: Request, res: Response, next: NextFunction) => {
  console.log('🔐 [AUTH] Verificando autenticación...');
  
  try {
    // Obtener el token del header
    const token = req.header('Authorization')?.replace('Bearer ', '');

    if (!token) {
      console.log('❌ [AUTH] No se proporcionó token de autorización');
      return res.status(401).json({ message: 'No hay token, autorización denegada' });
    }

    console.log('🔑 [AUTH] Token encontrado, verificando...');

    // Verificar el token
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      console.error('❌ [AUTH] JWT_SECRET no está definido en variables de entorno');
      throw new Error('JWT_SECRET is not defined');
    }

    const decoded = jwt.verify(token, jwtSecret) as any;
    console.log(`👤 [AUTH] Token válido para usuario ID: ${decoded.user.id}`);
    
    // Buscar el usuario
    const user = await User.findById(decoded.user.id).select('-password');
    
    if (!user) {
      console.log(`❌ [AUTH] Usuario no encontrado en base de datos: ${decoded.user.id}`);
      return res.status(401).json({ message: 'Token no válido' });
    }

    console.log(`✅ [AUTH] Usuario autenticado: ${user.username} (${user.role})`);
    req.user = user;
    next();
  } catch (error: any) {
    console.error('❌ [AUTH] Error en middleware de autenticación:', error.message);
    res.status(401).json({ message: 'Token no válido' });
  }
};

// Middleware para verificar si es admin
export const adminAuth = async (req: Request, res: Response, next: NextFunction) => {
  console.log('👑 [ADMIN] Verificando permisos de administrador...');
  
  try {
    await auth(req, res, () => {});
    
    if (req.user.role !== 'admin') {
      console.log(`❌ [ADMIN] Acceso denegado. Usuario ${req.user.username} tiene rol: ${req.user.role}`);
      return res.status(403).json({ message: 'Acceso denegado. Se requieren permisos de administrador' });
    }
    
    console.log(`✅ [ADMIN] Acceso permitido para administrador: ${req.user.username}`);
    next();
  } catch (error: any) {
    console.error('❌ [ADMIN] Error en middleware de admin auth:', error.message);
    res.status(403).json({ message: 'Acceso denegado' });
  }
};

// Middleware para verificar si es admin o reparto
export const staffAuth = async (req: Request, res: Response, next: NextFunction) => {
  console.log('👥 [STAFF] Verificando permisos de personal...');
  
  try {
    await auth(req, res, () => {});
    
    if (!['admin', 'reparto'].includes(req.user.role)) {
      console.log(`❌ [STAFF] Acceso denegado. Usuario ${req.user.username} tiene rol: ${req.user.role}`);
      return res.status(403).json({ message: 'Acceso denegado. Se requieren permisos de personal' });
    }
    
    console.log(`✅ [STAFF] Acceso permitido para personal: ${req.user.username} (${req.user.role})`);
    next();
  } catch (error: any) {
    console.error('❌ [STAFF] Error en middleware de staff auth:', error.message);
    res.status(403).json({ message: 'Acceso denegado' });
  }
}; 