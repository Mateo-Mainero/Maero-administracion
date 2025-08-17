export type CellData = string | number | boolean | Date | null;

// Reworked to be more flexible. `fecha` is no longer a top-level property.
export interface ClientSheetEntry {
  id: string;
  values: { [header: string]: CellData };
  // Calculated values, will be added dynamically in ClientDetail component
  subtotal?: number;
  saldoFinal?: number;
}

export interface Client {
  id?: string | number;
  _id?: string;
  name: string;
  contact?: string;
  email?: string;
  businessName?: string;
  address?: string;
  phone?: string;
  zone?: string;
  notes?: string;
  groupId?: string | number;
  sheetHeaders?: string[]; // Stores the original headers from the Excel sheet.
  sheet?: ClientSheetEntry[];
}

export interface ClientGroup {
  id: string | number;
  _id?: string;
  name: string;
  clients: Client[];
  clientObjects?: Client[];
}

export interface Employee {
  id: number;
  name: string;
}

export interface Sale {
  id: string;
  employee: string;
  client: string;
  amount: number;
  date: Date;
  paymentMethod: 'Efectivo' | 'Transferencia' | 'Cheque';
}

export interface PendingDelivery {
  id: string;
  clientId: number;
  clientName: string;
  amount: number;
  paymentMethod: 'Efectivo' | 'Transferencia' | 'Cheque';
  submissionDate: Date;
  imagePreview?: string;
}

export type View = 'dashboard' | 'clients' | 'client-detail' | 'employees' | 'suppliers' | 'accounts' | 'deliveries';

// Re-export types from client.ts for backward compatibility
export * from './types/client';