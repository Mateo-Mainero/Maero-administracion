import mongoose, { Document, Schema } from 'mongoose';

export interface ISimpleSale extends Document {
  saleNumber: string;
  clientId: mongoose.Types.ObjectId;
  clientName: string;
  kg: number;
  price: number;
  subtotal: number;
  paymentAmount: number;
  paymentMethod: 'Efectivo' | 'Transferencia' | 'Cheque';
  employee: string;
  saleDate: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const SimpleSaleSchema: Schema = new Schema({
  saleNumber: {
    type: String,
    required: true,
    unique: true,
  },
  clientId: {
    type: Schema.Types.ObjectId,
    ref: 'Client',
    required: true,
  },
  clientName: {
    type: String,
    required: true,
    trim: true,
  },
  kg: {
    type: Number,
    required: true,
    min: 0,
  },
  price: {
    type: Number,
    required: true,
    min: 0,
  },
  subtotal: {
    type: Number,
    required: true,
    min: 0,
  },
  paymentAmount: {
    type: Number,
    required: true,
    min: 0,
  },
  paymentMethod: {
    type: String,
    enum: ['Efectivo', 'Transferencia', 'Cheque'],
    required: true,
  },
  employee: {
    type: String,
    required: true,
    trim: true,
  },
  saleDate: {
    type: Date,
    required: true,
    default: Date.now,
  },
  notes: {
    type: String,
    trim: true,
  }
}, {
  timestamps: true,
});

// Índices para búsquedas eficientes
SimpleSaleSchema.index({ saleNumber: 1 });
SimpleSaleSchema.index({ clientId: 1 });
SimpleSaleSchema.index({ clientName: 'text' });
SimpleSaleSchema.index({ paymentMethod: 1 });
SimpleSaleSchema.index({ employee: 1 });
SimpleSaleSchema.index({ saleDate: -1 });

// Middleware para generar número de venta automáticamente
SimpleSaleSchema.pre('save', async function(next) {
  if (this.isNew && !this.saleNumber) {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    
    // Contar ventas del día
    const dailySales = await mongoose.model('SimpleSale').countDocuments({
      saleDate: {
        $gte: new Date(today.getFullYear(), today.getMonth(), today.getDate()),
        $lt: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1)
      }
    });
    
    this.saleNumber = `V${year}${month}${day}-${String(dailySales + 1).padStart(3, '0')}`;
  }
  next();
});

export default mongoose.model<ISimpleSale>('SimpleSale', SimpleSaleSchema);
