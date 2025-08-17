import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import authService from '../../services/auth.service';
import './ProtectedRoute.css';

const ProtectedRoute = ({ children, requiredRole = null }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const checkAuth = async () => {
      try {
        console.log('🔒 [PROTECTED] Verificando autenticación...');
        
        // Verificar si el usuario está autenticado
        if (!authService.isAuthenticated()) {
          console.log('❌ [PROTECTED] Usuario no autenticado, redirigiendo a login');
          navigate('/login');
          return;
        }

        // Verificar si el token es válido
        const isTokenValid = await authService.validateToken();
        if (!isTokenValid) {
          console.log('❌ [PROTECTED] Token inválido, redirigiendo a login');
          navigate('/login');
          return;
        }

        // Si se requiere un rol específico, verificarlo
        if (requiredRole) {
          const userRole = authService.getUserRole();
          console.log(`🔍 [PROTECTED] Verificando rol requerido: ${requiredRole}, usuario tiene: ${userRole}`);
          
          if (userRole !== requiredRole) {
            console.log(`❌ [PROTECTED] Rol insuficiente: ${userRole} < ${requiredRole}`);
            navigate('/unauthorized');
            return;
          }
        }

        console.log('✅ [PROTECTED] Usuario autorizado, renderizando contenido');
        setIsAuthorized(true);
        
      } catch (error) {
        console.error('❌ [PROTECTED] Error verificando autenticación:', error);
        navigate('/login');
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, [navigate, requiredRole]);

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner">
          🔄
        </div>
        <p>Verificando autenticación...</p>
      </div>
    );
  }

  if (!isAuthorized) {
    return null;
  }

  return children;
};

export default ProtectedRoute; 