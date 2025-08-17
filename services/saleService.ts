import type { Sale } from '../types';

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

// Interfaz para crear una nueva venta
export interface CreateSaleData {
  clientId: string;
  kg: number;
  price: number;
  subtotal: number;
  paymentAmount: number;
  paymentMethod: 'Efectivo' | 'Transferencia' | 'Cheque';
  employee?: string;
  notes?: string;
}

// Interfaz para la respuesta de la API
export interface SaleResponse {
  _id: string;
  saleNumber: string;
  clientId: {
    _id: string;
    name: string;
    businessName?: string;
  };
  clientName: string;
  kg: number;
  price: number;
  subtotal: number;
  paymentAmount: number;
  paymentMethod: 'Efectivo' | 'Transferencia' | 'Cheque';
  employee: string;
  saleDate: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// Obtener todas las ventas
export const fetchSales = async (params?: {
  page?: number;
  limit?: number;
  clientId?: string;
  paymentMethod?: string;
  startDate?: string;
  endDate?: string;
  sortBy?: string;
  sortOrder?: string;
}): Promise<{ sales: SaleResponse[]; pagination: any }> => {
  const token = getAuthToken();
  if (!token) {
    throw new Error('No hay token de autenticación');
  }

  const queryParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        queryParams.append(key, value.toString());
      }
    });
  }

  const response = await fetch(`${API_BASE_URL}/simple-sales?${queryParams}`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  return handleApiResponse(response);
};

// Crear una nueva venta
export const createSale = async (saleData: CreateSaleData): Promise<SaleResponse> => {
  const token = getAuthToken();
  if (!token) {
    throw new Error('No hay token de autenticación');
  }

  const response = await fetch(`${API_BASE_URL}/simple-sales`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(saleData),
  });

  return handleApiResponse(response);
};

// Obtener una venta específica
export const fetchSale = async (id: string): Promise<SaleResponse> => {
  const token = getAuthToken();
  if (!token) {
    throw new Error('No hay token de autenticación');
  }

  const response = await fetch(`${API_BASE_URL}/simple-sales/${id}`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  return handleApiResponse(response);
};

// Actualizar una venta existente
export const updateSale = async (id: string, updates: Partial<CreateSaleData>): Promise<SaleResponse> => {
  const token = getAuthToken();
  if (!token) {
    throw new Error('No hay token de autenticación');
  }

  const response = await fetch(`${API_BASE_URL}/simple-sales/${id}`, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(updates),
  });

  return handleApiResponse(response);
};

// Eliminar una venta
export const deleteSale = async (id: string): Promise<{ message: string }> => {
  const token = getAuthToken();
  if (!token) {
    throw new Error('No hay token de autenticación');
  }

  const response = await fetch(`${API_BASE_URL}/simple-sales/${id}`, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  return handleApiResponse(response);
};

// Obtener estadísticas de ventas
export const fetchSalesStats = async (params?: {
  startDate?: string;
  endDate?: string;
}): Promise<any> => {
  const token = getAuthToken();
  if (!token) {
    throw new Error('No hay token de autenticación');
  }

  const queryParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        queryParams.append(key, value.toString());
      }
    });
  }

  const response = await fetch(`${API_BASE_URL}/simple-sales/stats/summary?${queryParams}`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  return handleApiResponse(response);
};

// Convertir la respuesta de la API al formato del frontend
export const convertSaleResponseToSale = (saleResponse: SaleResponse): Sale => {
  return {
    id: saleResponse.saleNumber,
    employee: saleResponse.employee,
    client: saleResponse.clientName,
    amount: saleResponse.subtotal,
    date: new Date(saleResponse.saleDate),
    paymentMethod: saleResponse.paymentMethod,
  };
};
