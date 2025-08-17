import mongoose, { Document, Schema } from 'mongoose';

export interface ISaleItem {
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  notes?: string;
}

export interface ISale extends Document {
  saleNumber: string;
  items: ISaleItem[];
  subtotal: number;
  total: number;
  paymentMethod: 'efectivo' | 'tarjeta' | 'transferencia' | 'cheque';
  status: 'completada' | 'cancelada' | 'pendiente';
  seller: mongoose.Types.ObjectId;
  client: mongoose.Types.ObjectId;
  spreadsheet: mongoose.Types.ObjectId; // Planilla Excel asociada
  saleDate: Date;
  deliveryDate?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const SaleItemSchema: Schema = new Schema({
  productName: {
    type: String,
    required: true,
    trim: true,
  },
  quantity: {
    type: Number,
    required: true,
    min: 0,
  },
  unitPrice: {
    type: Number,
    required: true,
    min: 0,
  },
  totalPrice: {
    type: Number,
    required: true,
    min: 0,
  },
  notes: {
    type: String,
    trim: true,
  }
});

const SaleSchema: Schema = new Schema({
  saleNumber: {
    type: String,
    required: true,
    unique: true,
  },
  items: [SaleItemSchema],
  subtotal: {
    type: Number,
    required: true,
    min: 0,
  },
  total: {
    type: Number,
    required: true,
    min: 0,
  },
  paymentMethod: {
    type: String,
    enum: ['efectivo', 'tarjeta', 'transferencia', 'cheque'],
    required: true,
  },
  status: {
    type: String,
    enum: ['completada', 'cancelada', 'pendiente'],
    default: 'completada',
  },
  seller: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  client: {
    type: Schema.Types.ObjectId,
    ref: 'Client',
    required: true,
  },
  spreadsheet: {
    type: Schema.Types.ObjectId,
    ref: 'Spreadsheet',
    required: true,
  },
  saleDate: {
    type: Date,
    required: true,
    default: Date.now,
  },
  deliveryDate: {
    type: Date,
  },
  notes: {
    type: String,
    trim: true,
  },
}, {
  timestamps: true,
});

// Índices para búsquedas eficientes
SaleSchema.index({ saleNumber: 1 });
SaleSchema.index({ seller: 1 });
SaleSchema.index({ client: 1 });
SaleSchema.index({ spreadsheet: 1 });
SaleSchema.index({ status: 1 });
SaleSchema.index({ saleDate: -1 });
SaleSchema.index({ deliveryDate: 1 });

// Middleware para generar número de venta automáticamente
SaleSchema.pre('save', async function(next) {
  if (this.isNew && !this.saleNumber) {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    
    // Contar ventas del día
    const dailySales = await mongoose.model('Sale').countDocuments({
      saleDate: {
        $gte: new Date(today.getFullYear(), today.getMonth(), today.getDate()),
        $lt: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1)
      }
    });
    
    this.saleNumber = `V${year}${month}${day}-${String(dailySales + 1).padStart(3, '0')}`;
  }
  next();
});

export default mongoose.model<ISale>('Sale', SaleSchema); 