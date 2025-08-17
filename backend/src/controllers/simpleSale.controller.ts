import { Request, Response } from 'express';
import SimpleSale from '../models/SimpleSale.model';
import Client from '../models/Client.model';

// @desc    Get all sales
// @route   GET /api/simple-sales
// @access  Private
export const getSales = async (req: Request, res: Response) => {
  console.log('🔄 [SIMPLE_SALE] Obteniendo lista de ventas...');
  
  try {
    const { 
      page = 1, 
      limit = 20, 
      clientId, 
      paymentMethod, 
      startDate, 
      endDate,
      sortBy = 'saleDate', 
      sortOrder = 'desc' 
    } = req.query;

    const query: any = {};

    // Filtro por cliente
    if (clientId) {
      query.clientId = clientId;
      console.log(`👥 [SIMPLE_SALE] Filtro por cliente: ${clientId}`);
    }

    // Filtro por método de pago
    if (paymentMethod) {
      query.paymentMethod = paymentMethod;
      console.log(`💳 [SIMPLE_SALE] Filtro por método de pago: ${paymentMethod}`);
    }

    // Filtro por rango de fechas
    if (startDate || endDate) {
      query.saleDate = {};
      if (startDate) {
        query.saleDate.$gte = new Date(startDate as string);
        console.log(`📅 [SIMPLE_SALE] Fecha desde: ${startDate}`);
      }
      if (endDate) {
        query.saleDate.$lte = new Date(endDate as string);
        console.log(`📅 [SIMPLE_SALE] Fecha hasta: ${endDate}`);
      }
    }

    // Configuración de ordenamiento
    const sortOptions: any = {};
    sortOptions[sortBy as string] = sortOrder === 'desc' ? -1 : 1;
    console.log(`📊 [SIMPLE_SALE] Opciones de ordenamiento: ${sortOptions}`);

    const sales = await SimpleSale.find(query)
      .sort(sortOptions)
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit))
      .populate('clientId', 'name businessName');

    const total = await SimpleSale.countDocuments(query);

    console.log(`✅ [SIMPLE_SALE] Ventas encontradas: ${sales.length}/${total} (página ${page})`);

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
    console.error('❌ [SIMPLE_SALE] Error obteniendo ventas:', error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Get single sale
// @route   GET /api/simple-sales/:id
// @access  Private
export const getSale = async (req: Request, res: Response) => {
  const { id } = req.params;
  console.log(`🔄 [SIMPLE_SALE] Buscando venta con ID: ${id}`);
  
  try {
    const sale = await SimpleSale.findById(id).populate('clientId', 'name businessName');
    
    if (!sale) {
      console.log(`❌ [SIMPLE_SALE] Venta no encontrada: ${id}`);
      return res.status(404).json({ message: 'Venta no encontrada' });
    }

    console.log(`✅ [SIMPLE_SALE] Venta encontrada: ${sale.saleNumber}`);
    res.json(sale);
  } catch (error: any) {
    console.error(`❌ [SIMPLE_SALE] Error obteniendo venta ${id}:`, error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Create new sale
// @route   POST /api/simple-sales
// @access  Private
export const createSale = async (req: Request, res: Response) => {
  console.log('🔄 [SIMPLE_SALE] Creando nueva venta...');
  console.log('📝 [SIMPLE_SALE] Datos de la venta:', req.body);
  
  try {
    const { 
      clientId, 
      kg, 
      price, 
      subtotal, 
      paymentAmount, 
      paymentMethod, 
      employee, 
      notes 
    } = req.body;

    // Validar que el cliente existe
    const client = await Client.findById(clientId);
    if (!client) {
      console.log(`❌ [SIMPLE_SALE] Cliente no encontrado: ${clientId}`);
      return res.status(400).json({ message: 'Cliente no encontrado' });
    }

    // Validar datos de la venta
    if (kg <= 0 || price <= 0 || subtotal <= 0) {
      console.log(`❌ [SIMPLE_SALE] Datos de venta inválidos: kg=${kg}, price=${price}, subtotal=${subtotal}`);
      return res.status(400).json({ message: 'KG, precio y subtotal deben ser números positivos' });
    }

    if (paymentAmount < 0) {
      console.log(`❌ [SIMPLE_SALE] Monto de pago inválido: ${paymentAmount}`);
      return res.status(400).json({ message: 'El monto de pago no puede ser negativo' });
    }

    // Validar método de pago
    const validPaymentMethods = ['Efectivo', 'Transferencia', 'Cheque'];
    if (!validPaymentMethods.includes(paymentMethod)) {
      console.log(`❌ [SIMPLE_SALE] Método de pago inválido: ${paymentMethod}`);
      return res.status(400).json({ message: 'Método de pago inválido' });
    }

    const sale = new SimpleSale({
      clientId,
      clientName: client.name,
      kg,
      price,
      subtotal,
      paymentAmount,
      paymentMethod,
      employee: employee || 'Admin',
      notes
    });

    await sale.save();
    console.log(`✅ [SIMPLE_SALE] Venta creada exitosamente: ${sale.saleNumber} (ID: ${sale._id})`);

    // Populate client info before sending response
    await sale.populate('clientId', 'name businessName');

    res.status(201).json(sale);
  } catch (error: any) {
    console.error('❌ [SIMPLE_SALE] Error creando venta:', error.message);
    if (error.name === 'ValidationError') {
      console.log('⚠️ [SIMPLE_SALE] Errores de validación:', error.errors);
      return res.status(400).json({ message: 'Datos de venta inválidos', errors: error.errors });
    }
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Update sale
// @route   PUT /api/simple-sales/:id
// @access  Private
export const updateSale = async (req: Request, res: Response) => {
  const { id } = req.params;
  console.log(`🔄 [SIMPLE_SALE] Actualizando venta con ID: ${id}`);
  console.log('📝 [SIMPLE_SALE] Datos de actualización:', req.body);
  
  try {
    const { 
      kg, 
      price, 
      subtotal, 
      paymentAmount, 
      paymentMethod, 
      employee, 
      notes 
    } = req.body;

    // Validar datos de la venta
    if (kg && kg <= 0) {
      console.log(`❌ [SIMPLE_SALE] KG inválido: ${kg}`);
      return res.status(400).json({ message: 'KG debe ser un número positivo' });
    }

    if (price && price <= 0) {
      console.log(`❌ [SIMPLE_SALE] Precio inválido: ${price}`);
      return res.status(400).json({ message: 'Precio debe ser un número positivo' });
    }

    if (subtotal && subtotal <= 0) {
      console.log(`❌ [SIMPLE_SALE] Subtotal inválido: ${subtotal}`);
      return res.status(400).json({ message: 'Subtotal debe ser un número positivo' });
    }

    if (paymentAmount && paymentAmount < 0) {
      console.log(`❌ [SIMPLE_SALE] Monto de pago inválido: ${paymentAmount}`);
      return res.status(400).json({ message: 'El monto de pago no puede ser negativo' });
    }

    // Validar método de pago si se está actualizando
    if (paymentMethod) {
      const validPaymentMethods = ['Efectivo', 'Transferencia', 'Cheque'];
      if (!validPaymentMethods.includes(paymentMethod)) {
        console.log(`❌ [SIMPLE_SALE] Método de pago inválido: ${paymentMethod}`);
        return res.status(400).json({ message: 'Método de pago inválido' });
      }
    }

    const sale = await SimpleSale.findByIdAndUpdate(
      id,
      { kg, price, subtotal, paymentAmount, paymentMethod, employee, notes },
      { new: true, runValidators: true }
    ).populate('clientId', 'name businessName');

    if (!sale) {
      console.log(`❌ [SIMPLE_SALE] Venta no encontrada para actualizar: ${id}`);
      return res.status(404).json({ message: 'Venta no encontrada' });
    }

    console.log(`✅ [SIMPLE_SALE] Venta actualizada exitosamente: ${sale.saleNumber}`);
    res.json(sale);
  } catch (error: any) {
    console.error(`❌ [SIMPLE_SALE] Error actualizando venta ${id}:`, error.message);
    if (error.name === 'ValidationError') {
      console.log('⚠️ [SIMPLE_SALE] Errores de validación:', error.errors);
      return res.status(400).json({ message: 'Datos de venta inválidos', errors: error.errors });
    }
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Delete sale
// @route   DELETE /api/simple-sales/:id
// @access  Private (Admin only)
export const deleteSale = async (req: Request, res: Response) => {
  const { id } = req.params;
  console.log(`🔄 [SIMPLE_SALE] Eliminando venta con ID: ${id}`);
  
  try {
    const sale = await SimpleSale.findByIdAndDelete(id);

    if (!sale) {
      console.log(`❌ [SIMPLE_SALE] Venta no encontrada para eliminar: ${id}`);
      return res.status(404).json({ message: 'Venta no encontrada' });
    }

    console.log(`✅ [SIMPLE_SALE] Venta eliminada: ${sale.saleNumber}`);
    res.json({ message: 'Venta eliminada correctamente' });
  } catch (error: any) {
    console.error(`❌ [SIMPLE_SALE] Error eliminando venta ${id}:`, error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Get sales statistics
// @route   GET /api/simple-sales/stats/summary
// @access  Private
export const getSalesStats = async (req: Request, res: Response) => {
  console.log('🔄 [SIMPLE_SALE] Obteniendo estadísticas de ventas...');
  
  try {
    const { startDate, endDate } = req.query;

    const query: any = {};
    if (startDate || endDate) {
      query.saleDate = {};
      if (startDate) query.saleDate.$gte = new Date(startDate as string);
      if (endDate) query.saleDate.$lte = new Date(endDate as string);
    }

    const stats = await SimpleSale.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          totalSales: { $sum: 1 },
          totalKg: { $sum: '$kg' },
          totalRevenue: { $sum: '$subtotal' },
          totalPayments: { $sum: '$paymentAmount' },
          avgPrice: { $avg: '$price' }
        }
      }
    ]);

    const paymentMethodStats = await SimpleSale.aggregate([
      { $match: query },
      {
        $group: {
          _id: '$paymentMethod',
          count: { $sum: 1 },
          total: { $sum: '$subtotal' }
        }
      }
    ]);

    const result = {
      summary: stats[0] || {
        totalSales: 0,
        totalKg: 0,
        totalRevenue: 0,
        totalPayments: 0,
        avgPrice: 0
      },
      byPaymentMethod: paymentMethodStats
    };

    console.log(`✅ [SIMPLE_SALE] Estadísticas obtenidas: ${result.summary.totalSales} ventas`);
    res.json(result);
  } catch (error: any) {
    console.error('❌ [SIMPLE_SALE] Error obteniendo estadísticas:', error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};
