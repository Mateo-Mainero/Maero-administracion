import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import authService from '../../services/auth.service';
import './Navigation.css';

const Navigation = () => {
  const [menu, setMenu] = useState(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const loadNavigationMenu = async () => {
      try {
        console.log('🍽️ [NAV] Cargando menú de navegación...');
        
        // Obtener menú desde el backend
        const response = await authService.getNavigationMenu();
        setMenu(response.menu);
        
        console.log('✅ [NAV] Menú cargado:', response.menu);
      } catch (error) {
        console.error('❌ [NAV] Error cargando menú:', error);
        // Fallback: usar rutas del localStorage
        const routes = authService.getUserRoutes();
        if (routes) {
          const fallbackMenu = createFallbackMenu(routes);
          setMenu(fallbackMenu);
        }
      }
    };

    loadNavigationMenu();
  }, []);

  const createFallbackMenu = (routes) => {
    const userRole = authService.getUserRole();
    
    if (userRole === 'admin') {
      return {
        main: [
          { name: 'Dashboard', path: routes.dashboard, icon: 'dashboard' },
          { name: 'Planillas', path: routes.spreadsheets, icon: 'spreadsheet' },
          { name: 'Clientes', path: routes.clients, icon: 'users' },
          { name: 'Ventas', path: routes.sales, icon: 'sales' },
          { name: 'Usuarios', path: routes.users, icon: 'settings' },
          { name: 'Reportes', path: routes.reports, icon: 'chart' }
        ],
        secondary: [
          { name: 'Configuración', path: routes.settings, icon: 'gear' },
          { name: 'Perfil', path: '/profile', icon: 'user' }
        ]
      };
    } else {
      return {
        main: [
          { name: 'Dashboard', path: routes.dashboard, icon: 'dashboard' },
          { name: 'Planillas', path: routes.spreadsheets, icon: 'spreadsheet' },
          { name: 'Clientes', path: routes.clients, icon: 'users' },
          { name: 'Ventas', path: routes.sales, icon: 'sales' },
          { name: 'Nueva Venta', path: routes.newSale, icon: 'plus' }
        ],
        secondary: [
          { name: 'Perfil', path: routes.profile, icon: 'user' }
        ]
      };
    }
  };

  const handleLogout = () => {
    console.log('🚪 [NAV] Usuario solicitando logout');
    authService.logout();
    navigate('/login');
  };

  const handleNavigation = (path) => {
    console.log(`🛣️ [NAV] Navegando a: ${path}`);
    navigate(path);
    setIsMenuOpen(false);
  };

  const isActiveRoute = (path) => {
    return location.pathname === path;
  };

  if (!menu) {
    return (
      <div className="navigation-loading">
        <div className="loading-spinner">🔄</div>
        <p>Cargando navegación...</p>
      </div>
    );
  }

  const user = authService.getUserData();
  const username = authService.getUsername();
  const userRole = authService.getUserRole();

  return (
    <nav className="navigation">
      <div className="nav-header">
        <div className="nav-brand">
          <h2>🚀 Maero22</h2>
          <span className="nav-subtitle">Sistema Frigorífico</span>
        </div>
        
        <div className="nav-user-info">
          <span className="user-role">
            {userRole === 'admin' ? '👑' : '🚚'} {userRole}
          </span>
          <span className="username">{username}</span>
        </div>
      </div>

      <div className="nav-toggle" onClick={() => setIsMenuOpen(!isMenuOpen)}>
        {isMenuOpen ? '✕' : '☰'}
      </div>

      <div className={`nav-menu ${isMenuOpen ? 'open' : ''}`}>
        {/* Menú Principal */}
        <div className="nav-section">
          <h3>📋 Menú Principal</h3>
          <ul className="nav-list">
            {menu.main.map((item, index) => (
              <li key={index}>
                <button
                  className={`nav-item ${isActiveRoute(item.path) ? 'active' : ''}`}
                  onClick={() => handleNavigation(item.path)}
                >
                  <span className="nav-icon">{item.icon}</span>
                  <span className="nav-text">{item.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Menú Secundario */}
        {menu.secondary && menu.secondary.length > 0 && (
          <div className="nav-section">
            <h3>⚙️ Configuración</h3>
            <ul className="nav-list">
              {menu.secondary.map((item, index) => (
                <li key={index}>
                  <button
                    className={`nav-item ${isActiveRoute(item.path) ? 'active' : ''}`}
                    onClick={() => handleNavigation(item.path)}
                  >
                    <span className="nav-icon">{item.icon}</span>
                    <span className="nav-text">{item.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Información del Sistema */}
        <div className="nav-section">
          <h3>ℹ️ Sistema</h3>
          <div className="system-info">
            <p>🔗 Backend: <span className="status-ok">Conectado</span></p>
            <p>👤 Usuario: {username}</p>
            <p>🎭 Rol: {userRole}</p>
            <p>🛣️ Rutas: <span className="status-ok">Dinámicas</span></p>
          </div>
        </div>

        {/* Botón de Logout */}
        <div className="nav-section">
          <button className="logout-button" onClick={handleLogout}>
            🚪 Cerrar Sesión
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navigation; 