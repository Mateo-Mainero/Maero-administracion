import type { Client, Sale, ClientSheetEntry, ClientGroup } from '../types';

const mockSheetHeaders = ['Fecha', 'Detalle', 'Precio', 'KG', 'Subtotal', 'Pagos', 'Saldo'];

const generateSheetData = (): ClientSheetEntry[] => {
    const data: ClientSheetEntry[] = [];
    const today = new Date();
    // Start from Jan 1st of the previous year
    const startDate = new Date(today.getFullYear() - 1, 0, 1);
    let runningBalance = 0;

    for(let i = 0; i < 15; i++) {
        const date = new Date(startDate);
        date.setDate(date.getDate() + (i * 25)); // Spread out dates across years
        
        const kg = parseFloat((Math.random() * 100 + 20).toFixed(2));
        const precio = parseFloat((Math.random() * 1.5 + 0.5).toFixed(2));
        const subtotal = parseFloat((kg * precio).toFixed(2));
        const pagos = i % 3 !== 0 ? parseFloat((subtotal * (Math.random() * 0.5 + 0.8)).toFixed(2)) : 0;
        runningBalance = runningBalance + subtotal - pagos;

        data.push({
            id: `row-${i}-${Math.random()}`,
            values: {
                'Fecha': date,
                'Detalle': `Compra de material ${i+1}`,
                'Precio': precio,
                'KG': kg,
                'Subtotal': subtotal,
                'Pagos': pagos,
                'Saldo': parseFloat(runningBalance.toFixed(2)),
            }
        });
    }
    return data;
}

const mockClients: Client[] = [
  {
    id: 1,
    name: 'Constructora XYZ',
    contact: 'Juan Perez',
    email: 'juan.perez@constructoraxyz.com',
    sheetHeaders: mockSheetHeaders,
    sheet: generateSheetData(),
  },
  {
    id: 2,
    name: 'Comercial del Sur S.A.',
    contact: 'Ana Gomez',
    email: 'agomez@comercialsur.com',
    sheetHeaders: mockSheetHeaders,
    sheet: generateSheetData(),
  },
  {
    id: 3,
    name: 'Mercado El Ahorro',
    contact: 'Carlos Lopez',
    email: 'gerencia@elahorro.com',
    sheetHeaders: mockSheetHeaders,
    sheet: generateSheetData(),
  },
    {
    id: 4,
    name: 'Restaurante Buen Sabor',
    contact: 'Maria Rodriguez',
    email: 'compras@buensabor.com',
    sheetHeaders: mockSheetHeaders,
    sheet: generateSheetData(),
  },
];

export const mockClientGroups: ClientGroup[] = [
  {
    id: 'group-1',
    name: 'Clientes Zona Norte',
    clients: [mockClients[0], mockClients[1]]
  },
  {
    id: 'group-2',
    name: 'Clientes Centro',
    clients: [mockClients[2], mockClients[3]]
  }
];


export const mockRecentSales: Sale[] = [
    {id: '#5123', employee: 'Empleado 1', client: 'Constructora XYZ', amount: 250.00, date: new Date(), paymentMethod: 'Transferencia'},
    {id: '#5122', employee: 'Empleado 2', client: 'Comercial del Sur S.A.', amount: 85.50, date: new Date(Date.now() - 86400000), paymentMethod: 'Efectivo'},
    {id: '#5121', employee: 'Empleado 1', client: 'Mercado El Ahorro', amount: 1200.00, date: new Date(Date.now() - 172800000), paymentMethod: 'Cheque'},
    {id: '#5120', employee: 'Empleado 2', client: 'Restaurante Buen Sabor', amount: 315.75, date: new Date(Date.now() - 259200000), paymentMethod: 'Efectivo'},
];