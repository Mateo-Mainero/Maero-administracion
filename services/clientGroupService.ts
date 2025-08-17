import type { ClientGroup } from '../types';

const API_BASE_URL = 'http://localhost:5001/api';

// Función auxiliar para obtener el token de autenticación
const getAuthToken = (): string | null => {
  return localStorage.getItem('token');
};

// Función auxiliar para manejar respuestas de la API
const handleApiResponse = async (response: Response) => {
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Error HTTP: ${response.status}`);
  }
  return response.json();
};

// Obtener todos los grupos de clientes
export const fetchClientGroups = async (): Promise<ClientGroup[]> => {
  const token = getAuthToken();
  if (!token) {
    throw new Error('No hay token de autenticación');
  }

  const response = await fetch(`${API_BASE_URL}/client-groups`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  return handleApiResponse(response);
};

// Crear un nuevo grupo de clientes
export const createClientGroup = async (name: string, description?: string): Promise<ClientGroup> => {
  const token = getAuthToken();
  if (!token) {
    throw new Error('No hay token de autenticación');
  }

  const response = await fetch(`${API_BASE_URL}/client-groups`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ name, description }),
  });

  return handleApiResponse(response);
};

// Actualizar un grupo de clientes existente
export const updateClientGroup = async (id: string, updates: Partial<ClientGroup>): Promise<ClientGroup> => {
  const token = getAuthToken();
  if (!token) {
    throw new Error('No hay token de autenticación');
  }

  const response = await fetch(`${API_BASE_URL}/client-groups/${id}`, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(updates),
  });

  return handleApiResponse(response);
};

// Eliminar un grupo de clientes (soft delete)
export const deleteClientGroup = async (id: string | number): Promise<{ message: string }> => {
  const token = getAuthToken();
  if (!token) {
    throw new Error('No hay token de autenticación');
  }

  const response = await fetch(`${API_BASE_URL}/client-groups/${id}`, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  return handleApiResponse(response);
};

// Buscar un grupo por nombre (para evitar duplicados)
export const findClientGroupByName = async (name: string): Promise<ClientGroup | null> => {
  try {
    const groups = await fetchClientGroups();
    return groups.find(group => group.name.toLowerCase() === name.toLowerCase()) || null;
  } catch (error) {
    console.error('Error buscando grupo por nombre:', error);
    return null;
  }
};
