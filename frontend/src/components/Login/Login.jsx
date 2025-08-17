import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import authService from '../../services/auth.service';
import './Login.css';

const Login = () => {
  const [credentials, setCredentials] = useState({
    username: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setCredentials(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      console.log('🚀 [LOGIN] Iniciando proceso de login...');
      
      // Hacer login usando el servicio de autenticación
      const response = await authService.login(credentials);
      
      console.log('✅ [LOGIN] Login exitoso, respuesta del backend:', response);
      
      // Obtener la ruta específica del dashboard del usuario
      const dashboardRoute = response.routes.dashboard;
      
      console.log(`🛣️ [LOGIN] Navegando a ruta específica: ${dashboardRoute}`);
      
      // Navegar a la ruta específica del usuario (NO hardcodeada)
      navigate(dashboardRoute);
      
    } catch (error) {
      console.error('❌ [LOGIN] Error en el login:', error);
      setError(error.message || 'Error en el login');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (demoUser) => {
    setCredentials(demoUser);
    setLoading(true);
    setError('');

    try {
      console.log(`🧪 [LOGIN] Login de demostración con: ${demoUser.username}`);
      
      const response = await authService.login(demoUser);
      
      console.log('✅ [LOGIN] Login de demo exitoso:', response);
      
      const dashboardRoute = response.routes.dashboard;
      console.log(`🛣️ [LOGIN] Navegando a: ${dashboardRoute}`);
      
      navigate(dashboardRoute);
      
    } catch (error) {
      console.error('❌ [LOGIN] Error en login de demo:', error);
      setError(error.message || 'Error en el login de demostración');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <h1>🚀 Maero22</h1>
          <p>Sistema de Administración Frigorífica</p>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label htmlFor="username">Usuario:</label>
            <input
              type="text"
              id="username"
              name="username"
              value={credentials.username}
              onChange={handleInputChange}
              placeholder="Ingresa tu usuario"
              required
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Contraseña:</label>
            <input
              type="password"
              id="password"
              name="password"
              value={credentials.password}
              onChange={handleInputChange}
              placeholder="Ingresa tu contraseña"
              required
              disabled={loading}
            />
          </div>

          {error && (
            <div className="error-message">
              ❌ {error}
            </div>
          )}

          <button 
            type="submit" 
            className="login-button"
            disabled={loading}
          >
            {loading ? '🔄 Iniciando sesión...' : '🔐 Iniciar Sesión'}
          </button>
        </form>

        <div className="demo-logins">
          <h3>🧪 Accesos de Demostración:</h3>
          
          <div className="demo-buttons">
            <button
              onClick={() => handleDemoLogin({ username: 'admin', password: 'adminpass' })}
              className="demo-button admin"
              disabled={loading}
            >
              👑 Admin
            </button>
            
            <button
              onClick={() => handleDemoLogin({ username: 'reparto1', password: 'repartopass' })}
              className="demo-button reparto"
              disabled={loading}
            >
              🚚 Reparto 1
            </button>
            
            <button
              onClick={() => handleDemoLogin({ username: 'reparto2', password: 'repartopass' })}
              className="demo-button reparto"
              disabled={loading}
            >
              🚚 Reparto 2
            </button>
          </div>
          
          <div className="demo-info">
            <p><strong>Admin:</strong> Acceso completo al sistema</p>
            <p><strong>Reparto:</strong> Acceso limitado a sus funciones</p>
          </div>
        </div>

        <div className="login-footer">
          <p>🔗 Conectado al Backend: <span className="status-ok">localhost:5001</span></p>
          <p>📱 Sistema de rutas dinámicas implementado</p>
        </div>
      </div>
    </div>
  );
};

export default Login; 