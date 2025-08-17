import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IClient extends Document {
  name: string;
  businessName?: string;
  address?: string;
  phone?: string;
  email?: string;
  contactPerson?: string;
  zone?: string;
  isActive: boolean;
  notes?: string;
  group?: Types.ObjectId;  // Referencia al grupo
  createdAt: Date;
  updatedAt: Date;
}

const ClientSchema: Schema = new Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  businessName: {
    type: String,
    trim: true,
  },
  address: {
    type: String,
    trim: true,
  },
  phone: {
    type: String,
    trim: true,
  },
  email: {
    type: String,
    trim: true,
    lowercase: true,
  },
  group: {
    type: Schema.Types.ObjectId,
    ref: 'ClientGroup',
    index: true
  },
  contactPerson: {
    type: String,
    trim: true,
  },
  zone: {
    type: String,
    trim: true,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  notes: {
    type: String,
    trim: true,
  }
}, {
  timestamps: true,
});

// Índices para búsquedas eficientes
ClientSchema.index({ name: 'text' });
ClientSchema.index({ email: 1 }, { unique: true, sparse: true });
ClientSchema.index({ phone: 1 }, { sparse: true });
ClientSchema.index({ isActive: 1 });
ClientSchema.index({ group: 1 });

// Middleware para limpiar referencias cuando se elimina un cliente
ClientSchema.pre('findOneAndDelete', async function(next) {
  const clientId = this.getQuery()['_id'];
  try {
    // Eliminar la referencia del grupo
    await mongoose.model('ClientGroup').updateMany(
      { clients: clientId },
      { $pull: { clients: clientId } }
    );
    next();
  } catch (error: any) {
    next(error);
  }
});

export default mongoose.model<IClient>('Client', ClientSchema); 