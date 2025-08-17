import { Request, Response } from 'express';
import Sale from '../models/Sale.model';
import Client from '../models/Client.model';
import Spreadsheet from '../models/Spreadsheet.model';
import User from '../models/User.model';

// @desc    Get dashboard summary
// @route   GET /api/reports/dashboard
// @access  Private
export const getDashboardSummary = async (req: Request, res: Response) => {
  console.log('📊 [REPORT] Obteniendo resumen del dashboard...');
  
  try {
    // Contar totales
    const totalSales = await Sale.countDocuments({ status: 'completada' });
    const totalClients = await Client.countDocuments({ isActive: true });
    const totalSpreadsheets = await Spreadsheet.countDocuments({ isActive: true });
    const totalUsers = await User.countDocuments();

    // Ventas del día
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const todaySales = await Sale.countDocuments({
      saleDate: { $gte: today, $lt: tomorrow },
      status: 'completada'
    });

    // Ingresos del día
    const todayRevenue = await Sale.aggregate([
      {
        $match: {
          saleDate: { $gte: today, $lt: tomorrow },
          status: 'completada'
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$total' }
        }
      }
    ]);

    // Ventas por rol de usuario
    const salesByRole = await Sale.aggregate([
      { $match: { status: 'completada' } },
      {
        $lookup: {
          from: 'users',
          localField: 'seller',
          foreignField: '_id',
          as: 'seller'
        }
      },
      { $unwind: '$seller' },
      {
        $group: {
          _id: '$seller.role',
          count: { $sum: 1 },
          total: { $sum: '$total' }
        }
      }
    ]);

    const summary = {
      totals: {
        sales: totalSales,
        clients: totalClients,
        spreadsheets: totalSpreadsheets,
        users: totalUsers
      },
      today: {
        sales: todaySales,
        revenue: todayRevenue[0]?.total || 0
      },
      salesByRole
    };

    console.log(`✅ [REPORT] Resumen del dashboard generado:`);
    console.log(`   Total ventas: ${totalSales}`);
    console.log(`   Total clientes: ${totalClients}`);
    console.log(`   Total planillas: ${totalSpreadsheets}`);
    console.log(`   Ventas hoy: ${todaySales}`);

    res.json(summary);
  } catch (error: any) {
    console.error('❌ [REPORT] Error obteniendo resumen del dashboard:', error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Get sales report by date range
// @route   GET /api/reports/sales
// @access  Private
export const getSalesReport = async (req: Request, res: Response) => {
  console.log('📊 [REPORT] Generando reporte de ventas...');
  console.log('📋 [REPORT] Parámetros:', req.query);
  
  try {
    const { startDate, endDate, seller, client, spreadsheet } = req.query;

    const query: any = { status: 'completada' };

    // Filtros
    if (startDate || endDate) {
      query.saleDate = {};
      if (startDate) {
        query.saleDate.$gte = new Date(startDate as string);
      }
      if (endDate) {
        query.saleDate.$lte = new Date(endDate as string);
      }
    }

    if (seller) query.seller = seller;
    if (client) query.client = client;
    if (spreadsheet) query.spreadsheet = spreadsheet;

    const sales = await Sale.find(query)
      .populate('seller', 'username')
      .populate('client', 'name businessName')
      .populate('spreadsheet', 'name category')
      .sort({ saleDate: -1 });

    const totalRevenue = sales.reduce((sum, sale) => sum + sale.total, 0);
    const totalItems = sales.reduce((sum, sale) => sum + sale.items.length, 0);

    const report = {
      filters: { startDate, endDate, seller, client, spreadsheet },
      summary: {
        totalSales: sales.length,
        totalRevenue,
        totalItems,
        averageSale: sales.length > 0 ? totalRevenue / sales.length : 0
      },
      sales
    };

    console.log(`✅ [REPORT] Reporte de ventas generado:`);
    console.log(`   Total ventas: ${sales.length}`);
    console.log(`   Ingresos totales: $${totalRevenue.toFixed(2)}`);
    console.log(`   Promedio por venta: $${report.summary.averageSale.toFixed(2)}`);

    res.json(report);
  } catch (error: any) {
    console.error('❌ [REPORT] Error generando reporte de ventas:', error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Get client report
// @route   GET /api/reports/clients
// @access  Private
export const getClientReport = async (req: Request, res: Response) => {
  console.log('📊 [REPORT] Generando reporte de clientes...');
  
  try {
    const clients = await Client.find({ isActive: true }).sort({ name: 1 });
    
    // Clientes por zona
    const clientsByZone = await Client.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$zone',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Top clientes por ventas
    const topClients = await Sale.aggregate([
      { $match: { status: 'completada' } },
      {
        $group: {
          _id: '$client',
          totalSales: { $sum: 1 },
          totalRevenue: { $sum: '$total' }
        }
      },
      { $sort: { totalRevenue: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'clients',
          localField: '_id',
          foreignField: '_id',
          as: 'client'
        }
      },
      { $unwind: '$client' },
      {
        $project: {
          clientName: '$client.name',
          businessName: '$client.businessName',
          zone: '$client.zone',
          totalSales: 1,
          totalRevenue: 1
        }
      }
    ]);

    const report = {
      summary: {
        totalClients: clients.length,
        clientsByZone,
        topClients
      },
      clients
    };

    console.log(`✅ [REPORT] Reporte de clientes generado:`);
    console.log(`   Total clientes: ${clients.length}`);
    console.log(`   Zonas: ${clientsByZone.length}`);
    console.log(`   Top clientes: ${topClients.length}`);

    res.json(report);
  } catch (error: any) {
    console.error('❌ [REPORT] Error generando reporte de clientes:', error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
}; 