// Configuración de la API del Backend
export const API_CONFIG = {
  // URL base del backend
  BASE_URL: 'http://localhost:5001',
  
  // Endpoints de la API
  ENDPOINTS: {
    // Autenticación
    LOGIN: '/api/auth/login',
    
    // Sistema de navegación
    ROUTES: {
      CURRENT: '/api/routes/current',
      MENU: '/api/routes/menu',
      USER: '/api/routes/user',
      TEST: '/api/routes/test'
    },
    
    // Planillas Excel
    SPREADSHEETS: {
      BASE: '/api/spreadsheets',
      UPLOAD: '/api/spreadsheets/upload',
      CATEGORIES: '/api/spreadsheets/categories'
    },
    
    // Clientes
    CLIENTS: {
      BASE: '/api/clients',
      ZONES: '/api/clients/zones'
    },
    
    // Ventas
    SALES: {
      BASE: '/api/sales',
      STATS: '/api/sales/stats',
      SELLER: '/api/sales/seller'
    },
    
    // Usuarios (solo admin)
    USERS: {
      BASE: '/api/users',
      PASSWORD: '/api/users'
    },
    
    // Reportes
    REPORTS: {
      DASHBOARD: '/api/reports/dashboard',
      SALES: '/api/reports/sales',
      CLIENTS: '/api/reports/clients'
    }
  },
  
  // Configuración de headers por defecto
  DEFAULT_HEADERS: {
    'Content-Type': 'application/json',
  },
  
  // Timeout de las peticiones
  TIMEOUT: 10000,
  
  // Configuración de CORS
  CORS: {
    credentials: 'include',
    mode: 'cors'
  }
};

// Función para construir URLs completas
export const buildApiUrl = (endpoint) => {
  return `${API_CONFIG.BASE_URL}${endpoint}`;
};

// Función para obtener headers con token de autenticación
export const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    ...API_CONFIG.DEFAULT_HEADERS,
    'Authorization': token ? `Bearer ${token}` : ''
  };
};

// Función para manejar respuestas de la API
export const handleApiResponse = async (response) => {
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
  }
  return response.json();
};

// Función para hacer peticiones a la API
export const apiRequest = async (endpoint, options = {}) => {
  const url = buildApiUrl(endpoint);
  const headers = getAuthHeaders();
  
  const config = {
    ...options,
    headers: {
      ...headers,
      ...options.headers
    }
  };
  
  try {
    const response = await fetch(url, config);
    return await handleApiResponse(response);
  } catch (error) {
    console.error('API Request Error:', error);
    throw error;
  }
};

// Funciones específicas para cada tipo de petición
export const api = {
  // GET request
  get: (endpoint) => apiRequest(endpoint),
  
  // POST request
  post: (endpoint, data) => apiRequest(endpoint, {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  
  // PUT request
  put: (endpoint, data) => apiRequest(endpoint, {
    method: 'PUT',
    body: JSON.stringify(data)
  }),
  
  // DELETE request
  delete: (endpoint) => apiRequest(endpoint, {
    method: 'DELETE'
  }),
  
  // PATCH request
  patch: (endpoint, data) => apiRequest(endpoint, {
    method: 'PATCH',
    body: JSON.stringify(data)
  })
}; 