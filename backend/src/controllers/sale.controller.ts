import { Request, Response } from 'express';
import Sale, { ISale } from '../models/Sale.model';
import Client from '../models/Client.model';
import Spreadsheet from '../models/Spreadsheet.model';

// @desc    Create new sale
// @route   POST /api/sales
// @access  Private
export const createSale = async (req: Request, res: Response) => {
  console.log('🔄 [SALE] Creando nueva venta...');
  console.log('📝 [SALE] Datos de la venta:', req.body);
  
  try {
    const { items, paymentMethod, clientId, spreadsheetId, saleDate, deliveryDate, notes } = req.body;

    if (!items || items.length === 0) {
      console.log('❌ [SALE] La venta no tiene productos');
      return res.status(400).json({ message: 'La venta debe tener al menos un producto' });
    }

    // Verificar que el cliente existe
    const client = await Client.findById(clientId);
    if (!client) {
      console.log(`❌ [SALE] Cliente no encontrado: ${clientId}`);
      return res.status(400).json({ message: 'Cliente no encontrado' });
    }

    // Verificar que la planilla existe
    const spreadsheet = await Spreadsheet.findById(spreadsheetId);
    if (!spreadsheet) {
      console.log(`❌ [SALE] Planilla no encontrada: ${spreadsheetId}`);
      return res.status(400).json({ message: 'Planilla no encontrada' });
    }

    console.log(`📦 [SALE] Procesando ${items.length} productos...`);
    console.log(`👤 [SALE] Cliente: ${client.name}`);
    console.log(`📄 [SALE] Planilla: ${spreadsheet.name}`);

    // Calcular totales
    let subtotal = 0;
    const saleItems = [];

    for (const item of items) {
      const totalPrice = item.unitPrice * item.quantity;
      subtotal += totalPrice;

      console.log(`💰 [SALE] ${item.productName}: ${item.quantity} x $${item.unitPrice} = $${totalPrice}`);

      saleItems.push({
        productName: item.productName,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        totalPrice,
        notes: item.notes
      });
    }

    // El total es igual al subtotal (sin IVA)
    const total = subtotal;

    console.log(`📊 [SALE] Resumen de la venta:`);
    console.log(`   Subtotal: $${subtotal.toFixed(2)}`);
    console.log(`   Total: $${total.toFixed(2)}`);

    const sale = new Sale({
      items: saleItems,
      subtotal,
      total,
      paymentMethod,
      seller: (req as any).user.id,
      client: clientId,
      spreadsheet: spreadsheetId,
      saleDate: saleDate || new Date(),
      deliveryDate,
      notes
    });

    await sale.save();
    console.log(`✅ [SALE] Venta creada exitosamente con ID: ${sale._id}`);

    // Populate references for response
    await sale.populate('client');
    await sale.populate('spreadsheet');
    await sale.populate('seller', 'username');

    console.log(`📋 [SALE] Venta completada para cliente: ${client.name}`);

    res.status(201).json(sale);
  } catch (error: any) {
    console.error('❌ [SALE] Error creando venta:', error.message);
    if (error.name === 'ValidationError') {
      console.log('⚠️ [SALE] Errores de validación:', error.errors);
      return res.status(400).json({ message: 'Datos de venta inválidos', errors: error.errors });
    }
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Get all sales
// @route   GET /api/sales
// @access  Private
export const getSales = async (req: Request, res: Response) => {
  console.log('🔄 [SALE] Obteniendo lista de ventas...');
  console.log('📋 [SALE] Parámetros de búsqueda:', req.query);
  
  try {
    const { 
      page = 1, 
      limit = 20, 
      status, 
      seller, 
      client,
      spreadsheet,
      startDate, 
      endDate,
      sortBy = 'saleDate',
      sortOrder = 'desc'
    } = req.query;

    const query: any = {};

    // Filtros
    if (status) {
      query.status = status;
      console.log(`🏷️ [SALE] Filtro por estado: ${status}`);
    }
    if (seller) {
      query.seller = seller;
      console.log(`👤 [SALE] Filtro por vendedor: ${seller}`);
    }
    if (client) {
      query.client = client;
      console.log(`👥 [SALE] Filtro por cliente: ${client}`);
    }
    if (spreadsheet) {
      query.spreadsheet = spreadsheet;
      console.log(`📄 [SALE] Filtro por planilla: ${spreadsheet}`);
    }

    // Filtro por fecha
    if (startDate || endDate) {
      query.saleDate = {};
      if (startDate) {
        query.saleDate.$gte = new Date(startDate as string);
        console.log(`📅 [SALE] Fecha inicio: ${startDate}`);
      }
      if (endDate) {
        query.saleDate.$lte = new Date(endDate as string);
        console.log(`📅 [SALE] Fecha fin: ${endDate}`);
      }
    }

    // Configuración de ordenamiento
    const sortOptions: any = {};
    sortOptions[sortBy as string] = sortOrder === 'desc' ? -1 : 1;
    console.log(`📊 [SALE] Ordenamiento: ${sortBy} ${sortOrder}`);

    const sales = await Sale.find(query)
      .populate('seller', 'username')
      .populate('client', 'name businessName')
      .populate('spreadsheet', 'name category')
      .sort(sortOptions)
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit));

    const total = await Sale.countDocuments(query);

    console.log(`✅ [SALE] Ventas encontradas: ${sales.length}/${total} (página ${page})`);

    res.json({
      sales,
      pagination: {
        currentPage: Number(page),
        totalPages: Math.ceil(total / Number(limit)),
        totalItems: total,
        itemsPerPage: Number(limit)
      }
    });
  } catch (error: any) {
    console.error('❌ [SALE] Error obteniendo ventas:', error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Get single sale
// @route   GET /api/sales/:id
// @access  Private
export const getSale = async (req: Request, res: Response) => {
  const { id } = req.params;
  console.log(`🔄 [SALE] Obteniendo venta con ID: ${id}`);
  
  try {
    const sale = await Sale.findById(id)
      .populate('seller', 'username')
      .populate('client', 'name businessName address phone email')
      .populate('spreadsheet', 'name category');
    
    if (!sale) {
      console.log(`❌ [SALE] Venta no encontrada: ${id}`);
      return res.status(404).json({ message: 'Venta no encontrada' });
    }

    console.log(`✅ [SALE] Venta encontrada: ${sale.saleNumber} - Cliente: ${(sale.client as any).name}`);
    res.json(sale);
  } catch (error: any) {
    console.error(`❌ [SALE] Error obteniendo venta ${id}:`, error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Update sale status
// @route   PATCH /api/sales/:id/status
// @access  Private
export const updateSaleStatus = async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status } = req.body;
  console.log(`🔄 [SALE] Actualizando estado de venta ${id} a: ${status}`);
  
  try {
    if (!['completada', 'cancelada', 'pendiente'].includes(status)) {
      console.log(`❌ [SALE] Estado inválido: ${status}`);
      return res.status(400).json({ message: 'Estado inválido' });
    }

    const sale = await Sale.findById(id);
    if (!sale) {
      console.log(`❌ [SALE] Venta no encontrada para actualizar estado: ${id}`);
      return res.status(404).json({ message: 'Venta no encontrada' });
    }

    console.log(`📊 [SALE] Estado actual: ${sale.status} → Nuevo estado: ${status}`);

    sale.status = status;
    await sale.save();
    console.log(`✅ [SALE] Estado de venta actualizado exitosamente: ${sale.saleNumber} → ${status}`);

    res.json(sale);
  } catch (error: any) {
    console.error(`❌ [SALE] Error actualizando estado de venta ${id}:`, error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Get sales statistics
// @route   GET /api/sales/stats
// @access  Private
export const getSalesStats = async (req: Request, res: Response) => {
  console.log('🔄 [SALE] Obteniendo estadísticas de ventas...');
  console.log('📋 [SALE] Parámetros de estadísticas:', req.query);
  
  try {
    const { startDate, endDate, spreadsheetId } = req.query;

    const dateFilter: any = {};
    if (startDate || endDate) {
      dateFilter.saleDate = {};
      if (startDate) {
        dateFilter.saleDate.$gte = new Date(startDate as string);
        console.log(`📅 [SALE] Fecha inicio para stats: ${startDate}`);
      }
      if (endDate) {
        dateFilter.saleDate.$lte = new Date(endDate as string);
        console.log(`📅 [SALE] Fecha fin para stats: ${endDate}`);
      }
    }

    if (spreadsheetId) {
      dateFilter.spreadsheet = spreadsheetId;
      console.log(`📄 [SALE] Filtro por planilla: ${spreadsheetId}`);
    }

    console.log('📊 [SALE] Calculando estadísticas...');

    // Estadísticas generales
    const totalSales = await Sale.countDocuments({ ...dateFilter, status: 'completada' });
    const totalRevenue = await Sale.aggregate([
      { $match: { ...dateFilter, status: 'completada' } },
      { $group: { _id: null, total: { $sum: '$total' } } }
    ]);

    // Ventas por método de pago
    const salesByPaymentMethod = await Sale.aggregate([
      { $match: { ...dateFilter, status: 'completada' } },
      { $group: { _id: '$paymentMethod', count: { $sum: 1 }, total: { $sum: '$total' } } }
    ]);

    // Ventas por día (últimos 7 días)
    const last7Days = new Date();
    last7Days.setDate(last7Days.getDate() - 7);
    
    const dailySales = await Sale.aggregate([
      { 
        $match: { 
          saleDate: { $gte: last7Days },
          status: 'completada'
        } 
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$saleDate' } },
          count: { $sum: 1 },
          total: { $sum: '$total' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Productos más vendidos
    const topProducts = await Sale.aggregate([
      { $match: { ...dateFilter, status: 'completada' } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.productName',
          totalQuantity: { $sum: '$items.quantity' },
          totalRevenue: { $sum: '$items.totalPrice' }
        }
      },
      { $sort: { totalQuantity: -1 } },
      { $limit: 10 }
    ]);

    const revenue = totalRevenue[0]?.total || 0;
    console.log(`✅ [SALE] Estadísticas calculadas:`);
    console.log(`   Total ventas: ${totalSales}`);
    console.log(`   Ingresos totales: $${revenue.toFixed(2)}`);
    console.log(`   Métodos de pago: ${salesByPaymentMethod.length}`);
    console.log(`   Días con ventas: ${dailySales.length}`);
    console.log(`   Top productos: ${topProducts.length}`);

    res.json({
      totalSales,
      totalRevenue: revenue,
      salesByPaymentMethod,
      dailySales,
      topProducts
    });
  } catch (error: any) {
    console.error('❌ [SALE] Error obteniendo estadísticas:', error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Get sales by seller
// @route   GET /api/sales/seller/:sellerId
// @access  Private
export const getSalesBySeller = async (req: Request, res: Response) => {
  const { sellerId } = req.params;
  console.log(`🔄 [SALE] Obteniendo ventas del vendedor: ${sellerId}`);
  console.log('📋 [SALE] Parámetros de búsqueda:', req.query);
  
  try {
    const { page = 1, limit = 20, startDate, endDate } = req.query;

    const dateFilter: any = {};
    if (startDate || endDate) {
      dateFilter.saleDate = {};
      if (startDate) {
        dateFilter.saleDate.$gte = new Date(startDate as string);
        console.log(`📅 [SALE] Fecha inicio para vendedor: ${startDate}`);
      }
      if (endDate) {
        dateFilter.saleDate.$lte = new Date(endDate as string);
        console.log(`📅 [SALE] Fecha fin para vendedor: ${endDate}`);
      }
    }

    const sales = await Sale.find({ 
      seller: sellerId, 
      ...dateFilter 
    })
      .populate('client', 'name businessName')
      .populate('spreadsheet', 'name category')
      .sort({ saleDate: -1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit));

    const total = await Sale.countDocuments({ seller: sellerId, ...dateFilter });

    console.log(`✅ [SALE] Ventas del vendedor ${sellerId}: ${sales.length}/${total} (página ${page})`);

    res.json({
      sales,
      pagination: {
        currentPage: Number(page),
        totalPages: Math.ceil(total / Number(limit)),
        totalItems: total,
        itemsPerPage: Number(limit)
      }
    });
  } catch (error: any) {
    console.error(`❌ [SALE] Error obteniendo ventas del vendedor ${sellerId}:`, error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
}; 