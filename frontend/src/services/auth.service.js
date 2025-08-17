import { api, API_CONFIG } from '../config/api.config';

class AuthService {
  // Login del usuario
  async login(credentials) {
    try {
      console.log('🔐 [AUTH] Iniciando login...', { username: credentials.username });
      
      const response = await api.post(API_CONFIG.ENDPOINTS.LOGIN, credentials);
      
      console.log('✅ [AUTH] Login exitoso:', response);
      
      // Guardar datos en localStorage
      this.saveUserData(response);
      
      return response;
    } catch (error) {
      console.error('❌ [AUTH] Error en login:', error);
      throw error;
    }
  }

  // Guardar datos del usuario en localStorage
  saveUserData(data) {
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    localStorage.setItem('routes', JSON.stringify(data.routes));
    localStorage.setItem('isAuthenticated', 'true');
    
    console.log('💾 [AUTH] Datos del usuario guardados en localStorage');
  }

  // Obtener datos del usuario del localStorage
  getUserData() {
    const user = localStorage.getItem('user');
    const routes = localStorage.getItem('routes');
    const token = localStorage.getItem('token');
    
    if (!user || !routes || !token) {
      return null;
    }
    
    return {
      user: JSON.parse(user),
      routes: JSON.parse(routes),
      token
    };
  }

  // Verificar si el usuario está autenticado
  isAuthenticated() {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    const routes = localStorage.getItem('routes');
    
    return !!(token && user && routes);
  }

  // Obtener token de autenticación
  getToken() {
    return localStorage.getItem('token');
  }

  // Obtener rutas del usuario
  getUserRoutes() {
    const routes = localStorage.getItem('routes');
    return routes ? JSON.parse(routes) : null;
  }

  // Obtener rol del usuario
  getUserRole() {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user).role : null;
  }

  // Obtener username del usuario
  getUsername() {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user).username : null;
  }

  // Obtener ID del usuario
  getUserId() {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user).id : null;
  }

  // Logout del usuario
  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('routes');
    localStorage.removeItem('isAuthenticated');
    
    console.log('🚪 [AUTH] Usuario deslogueado, localStorage limpiado');
  }

  // Obtener rutas actuales del usuario (desde el backend)
  async getCurrentUserRoutes() {
    try {
      const response = await api.get(API_CONFIG.ENDPOINTS.ROUTES.CURRENT);
      console.log('🛣️ [AUTH] Rutas actuales obtenidas:', response);
      return response;
    } catch (error) {
      console.error('❌ [AUTH] Error obteniendo rutas actuales:', error);
      throw error;
    }
  }

  // Obtener menú de navegación del usuario
  async getNavigationMenu() {
    try {
      const response = await api.get(API_CONFIG.ENDPOINTS.ROUTES.MENU);
      console.log('🍽️ [AUTH] Menú de navegación obtenido:', response);
      return response;
    } catch (error) {
      console.error('❌ [AUTH] Error obteniendo menú de navegación:', error);
      throw error;
    }
  }

  // Verificar si el token es válido
  async validateToken() {
    try {
      const response = await api.get(API_CONFIG.ENDPOINTS.ROUTES.CURRENT);
      return true;
    } catch (error) {
      console.error('❌ [AUTH] Token inválido:', error);
      this.logout();
      return false;
    }
  }

  // Obtener ruta del dashboard según el rol
  getDashboardRoute() {
    const routes = this.getUserRoutes();
    if (!routes) return null;
    
    return routes.dashboard;
  }

  // Obtener ruta específica según el nombre
  getRoute(routeName) {
    const routes = this.getUserRoutes();
    if (!routes) return null;
    
    return routes[routeName];
  }
}

// Crear instancia única del servicio
const authService = new AuthService();

export default authService; 