import { Request, Response } from 'express';
import User from '../models/User.model';

// @desc    Test endpoint to verify route generation
// @route   GET /api/routes/test
// @access  Public
export const testRouteGeneration = async (req: Request, res: Response) => {
  console.log('🧪 [ROUTES] Probando generación de rutas...');
  
  try {
    // Obtener todos los usuarios para probar
    const users = await User.find().select('-password');
    
    const testRoutes = users.map(user => {
      let routes = {};
      
      if (user.role === 'admin') {
        routes = {
          dashboard: '/admin',
          spreadsheets: '/admin/spreadsheets',
          clients: '/admin/clients',
          sales: '/admin/sales',
          users: '/admin/users',
          reports: '/admin/reports',
          settings: '/admin/settings'
        };
      } else if (user.role === 'reparto') {
        routes = {
          dashboard: `/reparto/${user.username}`,
          spreadsheets: `/reparto/${user.username}/spreadsheets`,
          clients: `/reparto/${user.username}/clients`,
          sales: `/reparto/${user.username}/sales`,
          newSale: `/reparto/${user.username}/sales/new`,
          profile: `/reparto/${user.username}/profile`
        };
      }
      
      return {
        user: {
          id: user._id,
          username: user.username,
          role: user.role
        },
        routes
      };
    });

    console.log('🧪 [ROUTES] Rutas de prueba generadas:', testRoutes);

    res.json({
      message: 'Prueba de generación de rutas',
      totalUsers: users.length,
      testRoutes
    });
  } catch (error: any) {
    console.error('❌ [ROUTES] Error en prueba de rutas:', error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Get user routes based on role and ID
// @route   GET /api/routes/user/:userId
// @access  Private
export const getUserRoutes = async (req: Request, res: Response) => {
  const { userId } = req.params;
  console.log(`🛣️ [ROUTES] Obteniendo rutas para usuario: ${userId}`);
  
  try {
    const user = await User.findById(userId).select('-password');
    
    if (!user) {
      console.log(`❌ [ROUTES] Usuario no encontrado: ${userId}`);
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    console.log(`✅ [ROUTES] Usuario encontrado: ${user.username} (rol: ${user.role})`);

    let routes = {};

    if (user.role === 'admin') {
      routes = {
        dashboard: '/admin',
        spreadsheets: '/admin/spreadsheets',
        clients: '/admin/clients',
        sales: '/admin/sales',
        users: '/admin/users',
        reports: '/admin/reports',
        settings: '/admin/settings'
      };
    } else if (user.role === 'reparto') {
      routes = {
        dashboard: `/reparto/${user.username}`,
        spreadsheets: `/reparto/${user.username}/spreadsheets`,
        clients: `/reparto/${user.username}/clients`,
        sales: `/reparto/${user.username}/sales`,
        newSale: `/reparto/${user.username}/sales/new`,
        profile: `/reparto/${user.username}/profile`
      };
    }

    console.log(`🛣️ [ROUTES] Rutas generadas para ${user.username}:`, routes);

    res.json({
      user: {
        id: user._id,
        username: user.username,
        role: user.role
      },
      routes
    });
  } catch (error: any) {
    console.error(`❌ [ROUTES] Error obteniendo rutas para usuario ${userId}:`, error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Get all available routes for current user
// @route   GET /api/routes/current
// @access  Private
export const getCurrentUserRoutes = async (req: Request, res: Response) => {
  const userId = (req as any).user.id;
  console.log(`🛣️ [ROUTES] Obteniendo rutas para usuario actual: ${userId}`);
  
  try {
    const user = await User.findById(userId).select('-password');
    
    if (!user) {
      console.log(`❌ [ROUTES] Usuario actual no encontrado: ${userId}`);
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    console.log(`✅ [ROUTES] Usuario actual: ${user.username} (rol: ${user.role})`);

    let routes = {};

    if (user.role === 'admin') {
      routes = {
        dashboard: '/admin',
        spreadsheets: '/admin/spreadsheets',
        clients: '/admin/clients',
        sales: '/admin/sales',
        users: '/admin/users',
        reports: '/admin/reports',
        settings: '/admin/settings'
      };
    } else if (user.role === 'reparto') {
      routes = {
        dashboard: `/reparto/${user.username}`,
        spreadsheets: `/reparto/${user.username}/spreadsheets`,
        clients: `/reparto/${user.username}/clients`,
        sales: `/reparto/${user.username}/sales`,
        newSale: `/reparto/${user.username}/sales/new`,
        profile: `/reparto/${user.username}/profile`
      };
    }

    console.log(`🛣️ [ROUTES] Rutas generadas para usuario actual ${user.username}:`, routes);

    res.json({
      user: {
        id: user._id,
        username: user.username,
        role: user.role
      },
      routes
    });
  } catch (error: any) {
    console.error(`❌ [ROUTES] Error obteniendo rutas para usuario actual ${userId}:`, error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Get navigation menu based on user role
// @route   GET /api/routes/menu
// @access  Private
export const getNavigationMenu = async (req: Request, res: Response) => {
  const userId = (req as any).user.id;
  console.log(`🍽️ [ROUTES] Obteniendo menú de navegación para usuario: ${userId}`);
  
  try {
    const user = await User.findById(userId).select('-password');
    
    if (!user) {
      console.log(`❌ [ROUTES] Usuario no encontrado para menú: ${userId}`);
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    console.log(`✅ [ROUTES] Generando menú para: ${user.username} (rol: ${user.role})`);

    let menu = {};

    if (user.role === 'admin') {
      menu = {
        main: [
          { name: 'Dashboard', path: '/admin', icon: 'dashboard' },
          { name: 'Planillas', path: '/admin/spreadsheets', icon: 'spreadsheet' },
          { name: 'Clientes', path: '/admin/clients', icon: 'users' },
          { name: 'Ventas', path: '/admin/sales', icon: 'sales' },
          { name: 'Usuarios', path: '/admin/users', icon: 'settings' },
          { name: 'Reportes', path: '/admin/reports', icon: 'chart' }
        ],
        secondary: [
          { name: 'Configuración', path: '/admin/settings', icon: 'gear' },
          { name: 'Perfil', path: '/admin/profile', icon: 'user' }
        ]
      };
    } else if (user.role === 'reparto') {
      menu = {
        main: [
          { name: 'Dashboard', path: `/reparto/${user.username}`, icon: 'dashboard' },
          { name: 'Planillas', path: `/reparto/${user.username}/spreadsheets`, icon: 'spreadsheet' },
          { name: 'Clientes', path: `/reparto/${user.username}/clients`, icon: 'users' },
          { name: 'Ventas', path: `/reparto/${user.username}/sales`, icon: 'sales' },
          { name: 'Nueva Venta', path: `/reparto/${user.username}/sales/new`, icon: 'plus' }
        ],
        secondary: [
          { name: 'Perfil', path: `/reparto/${user.username}/profile`, icon: 'user' }
        ]
      };
    }

    console.log(`🍽️ [ROUTES] Menú generado para ${user.username}:`, menu);

    res.json({
      user: {
        id: user._id,
        username: user.username,
        role: user.role
      },
      menu
    });
  } catch (error: any) {
    console.error(`❌ [ROUTES] Error obteniendo menú para usuario ${userId}:`, error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
}; 