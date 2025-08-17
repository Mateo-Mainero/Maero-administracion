import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IClientGroup extends Document {
  name: string;
  description?: string;
  clients: Types.ObjectId[];  // Array de referencias a Client
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ClientGroupSchema: Schema = new Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    unique: true,
  },
  description: {
    type: String,
    trim: true,
  },
  clients: [{
    type: Schema.Types.ObjectId,
    ref: 'Client'
  }],
  isActive: {
    type: Boolean,
    default: true,
  }
}, {
  timestamps: true,
});

// Índices para búsquedas eficientes
ClientGroupSchema.index({ name: 'text' });
ClientGroupSchema.index({ isActive: 1 });
ClientGroupSchema.index({ clients: 1 });

// Middleware para limpiar referencias cuando se elimina un grupo
ClientGroupSchema.pre('findOneAndDelete', async function(next) {
  const groupId = this.getQuery()['_id'];
  try {
    // Actualizar clientes que pertenecen a este grupo
    await mongoose.model('Client').updateMany(
      { group: groupId },
      { $unset: { group: '' } }
    );
    next();
  } catch (error: any) {
    next(error);
  }
});

export default mongoose.model<IClientGroup>('ClientGroup', ClientGroupSchema);
