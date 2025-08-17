import mongoose, { Document, Schema } from 'mongoose';

export interface ISpreadsheet extends Document {
  name: string;
  description?: string;
  filePath: string;
  originalFileName: string;
  uploadedBy: mongoose.Types.ObjectId;
  isActive: boolean;
  category: string; // Tipo de planilla (ventas, inventario, etc.)
  createdAt: Date;
  updatedAt: Date;
}

const SpreadsheetSchema: Schema = new Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    trim: true,
  },
  filePath: {
    type: String,
    required: true,
  },
  originalFileName: {
    type: String,
    required: true,
  },
  uploadedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  category: {
    type: String,
    required: true,
    enum: ['ventas', 'inventario', 'clientes', 'reparto', 'otros'],
    default: 'ventas'
  }
}, {
  timestamps: true,
});

// Índices para búsquedas eficientes
SpreadsheetSchema.index({ name: 'text', description: 'text' });
SpreadsheetSchema.index({ category: 1 });
SpreadsheetSchema.index({ uploadedBy: 1 });
SpreadsheetSchema.index({ isActive: 1 });

export default mongoose.model<ISpreadsheet>('Spreadsheet', SpreadsheetSchema); 