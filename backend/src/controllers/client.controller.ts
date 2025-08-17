import { Request, Response } from 'express';
import Client from '../models/Client.model';
import ClientGroup from '../models/ClientGroup.model';

// @desc    Get all clients
// @route   GET /api/clients
// @access  Private
export const getClients = async (req: Request, res: Response) => {
  console.log('🔄 [CLIENT] Obteniendo lista de clientes...');
  
  try {
    const { 
      page = 1, 
      limit = 20, 
      search, 
      zone, 
      groupId,
      sortBy = 'name', 
      sortOrder = 'asc' 
    } = req.query;

    const query: any = { isActive: true };
    const skip = (Number(page) - 1) * Number(limit);

    // Búsqueda por texto
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { businessName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search } }
      ];
    }

    // Filtro por zona
    if (zone) {
      query.zone = zone;
    }

    // Filtro por grupo
    if (groupId) {
      query.group = groupId;
    }

    // Configuración de ordenamiento
    const sortOptions: any = {};
    sortOptions[sortBy as string] = sortOrder === 'desc' ? -1 : 1;

    const [clients, total] = await Promise.all([
      Client.find(query)
        .populate('group', 'name')
        .sort(sortOptions)
        .skip(skip)
        .limit(Number(limit)),
      Client.countDocuments(query)
    ]);

    console.log(`✅ [CLIENT] Clientes encontrados: ${clients.length}/${total} (página ${page})`);

    res.json({
      clients,
      pagination: {
        currentPage: Number(page),
        totalPages: Math.ceil(total / Number(limit)),
        totalItems: total,
        itemsPerPage: Number(limit)
      }
    });
  } catch (error: any) {
    console.error('❌ [CLIENT] Error obteniendo clientes:', error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Get single client
// @route   GET /api/clients/:id
// @access  Private
export const getClient = async (req: Request, res: Response) => {
  const { id } = req.params;
  console.log(`🔄 [CLIENT] Buscando cliente con ID: ${id}`);
  
  try {
    const client = await Client.findById(id).populate('group', 'name');
    
    if (!client) {
      console.log(`❌ [CLIENT] Cliente no encontrado: ${id}`);
      return res.status(404).json({ message: 'Cliente no encontrado' });
    }

    console.log(`✅ [CLIENT] Cliente encontrado: ${client.name}`);
    res.json(client);
  } catch (error: any) {
    console.error(`❌ [CLIENT] Error obteniendo cliente ${id}:`, error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Create new client
// @route   POST /api/clients
// @access  Private
export const createClient = async (req: Request, res: Response) => {
  console.log('🔄 [CLIENT] Creando nuevo cliente...');
  console.log('📝 [CLIENT] Datos del cliente:', req.body);
  
  const session = await Client.startSession();
  session.startTransaction();
  
  try {
    const { name, businessName, address, phone, email, contactPerson, zone, notes, groupId } = req.body;

    // Verificar si el grupo existe si se proporciona un groupId
    if (groupId) {
      const group = await ClientGroup.findById(groupId).session(session);
      if (!group) {
        await session.abortTransaction();
        session.endSession();
        return res.status(404).json({ message: 'Grupo no encontrado' });
      }
    }

    const client = new Client({
      name,
      businessName,
      address,
      phone,
      email,
      contactPerson,
      zone,
      notes,
      group: groupId || undefined
    });

    await client.save({ session });
    
    // Si se proporcionó un groupId, agregar el cliente al grupo
    if (groupId) {
      await ClientGroup.findByIdAndUpdate(
        groupId,
        { $addToSet: { clients: client._id } },
        { session, new: true }
      );
    }

    await session.commitTransaction();
    session.endSession();
    
    console.log(`✅ [CLIENT] Cliente creado exitosamente: ${client.name} (ID: ${client._id})`);
    res.status(201).json(client);
    
  } catch (error: any) {
    await session.abortTransaction();
    session.endSession();
    
    console.error('❌ [CLIENT] Error creando cliente:', error.message);
    if (error.name === 'ValidationError') {
      console.log('⚠️ [CLIENT] Errores de validación:', error.errors);
      return res.status(400).json({ message: 'Datos de cliente inválidos', errors: error.errors });
    }
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Ya existe un cliente con ese correo electrónico o teléfono' });
    }
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Update client
// @route   PUT /api/clients/:id
// @access  Private
export const updateClient = async (req: Request, res: Response) => {
  const { id } = req.params;
  console.log(`🔄 [CLIENT] Actualizando cliente con ID: ${id}`);
  console.log('📝 [CLIENT] Datos de actualización:', req.body);
  
  const session = await Client.startSession();
  session.startTransaction();
  
  try {
    const { name, businessName, address, phone, email, contactPerson, zone, notes, isActive, groupId } = req.body;
    let client = await Client.findById(id).session(session);
    
    if (!client) {
      await session.abortTransaction();
      session.endSession();
      console.log(`❌ [CLIENT] Cliente no encontrado para actualizar: ${id}`);
      return res.status(404).json({ message: 'Cliente no encontrado' });
    }

    // Verificar si el grupo existe si se proporciona un groupId
    if (groupId) {
      const group = await ClientGroup.findById(groupId).session(session);
      if (!group) {
        await session.abortTransaction();
        session.endSession();
        return res.status(404).json({ message: 'Grupo no encontrado' });
      }
    }

    // Guardar el grupo anterior para actualizaciones
    const oldGroupId = client.group;

    // Actualizar datos del cliente
    client.name = name || client.name;
    client.businessName = businessName !== undefined ? businessName : client.businessName;
    client.address = address !== undefined ? address : client.address;
    client.phone = phone || client.phone;
    client.email = email || client.email;
    client.contactPerson = contactPerson !== undefined ? contactPerson : client.contactPerson;
    client.zone = zone || client.zone;
    client.notes = notes !== undefined ? notes : client.notes;
    client.isActive = isActive !== undefined ? isActive : client.isActive;
    
    // Actualizar grupo si es necesario
    if (groupId !== undefined) {
      client.group = groupId || undefined;
    }

    await client.save({ session });

    // Manejar cambios de grupo
    if (oldGroupId?.toString() !== groupId) {
      // Eliminar de grupo anterior si existía
      if (oldGroupId) {
        await ClientGroup.findByIdAndUpdate(
          oldGroupId,
          { $pull: { clients: client._id } },
          { session }
        );
      }
      
      // Agregar a nuevo grupo si se proporciona
      if (groupId) {
        await ClientGroup.findByIdAndUpdate(
          groupId,
          { $addToSet: { clients: client._id } },
          { session, new: true }
        );
      }
    }

    await session.commitTransaction();
    session.endSession();

    // Obtener el cliente actualizado con la información del grupo poblada
    const updatedClient = await Client.findById(id).populate('group', 'name');
    
    console.log(`✅ [CLIENT] Cliente actualizado exitosamente: ${updatedClient?.name}`);
    res.json(updatedClient);
  } catch (error: any) {
    await session.abortTransaction();
    session.endSession();
    
    console.error(`❌ [CLIENT] Error actualizando cliente ${id}:`, error.message);
    if (error.name === 'ValidationError') {
      console.log('⚠️ [CLIENT] Errores de validación:', error.errors);
      return res.status(400).json({ message: 'Datos de cliente inválidos', errors: error.errors });
    }
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Ya existe un cliente con ese correo electrónico o teléfono' });
    }
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Delete client (soft delete)
// @route   DELETE /api/clients/:id
// @access  Private (Admin only)
export const deleteClient = async (req: Request, res: Response) => {
  const { id } = req.params;
  console.log(`🔄 [CLIENT] Eliminando cliente con ID: ${id}`);
  
  const session = await Client.startSession();
  session.startTransaction();
  
  try {
    const client = await Client.findById(id).session(session);

    if (!client) {
      await session.abortTransaction();
      session.endSession();
      console.log(`❌ [CLIENT] Cliente no encontrado para eliminar: ${id}`);
      return res.status(404).json({ message: 'Cliente no encontrado' });
    }

    // Si el cliente está en un grupo, eliminarlo del grupo
    if (client.group) {
      await ClientGroup.findByIdAndUpdate(
        client.group,
        { $pull: { clients: client._id } },
        { session }
      );
    }

    // Realizar soft delete
    client.isActive = false;
    client.group = undefined; // Eliminar referencia al grupo
    await client.save({ session });

    await session.commitTransaction();
    session.endSession();

    console.log(`✅ [CLIENT] Cliente eliminado (soft delete): ${client.name}`);
    res.json({ 
      message: 'Cliente eliminado correctamente',
      clientId: client._id,
      groupId: client.group
    });
  } catch (error: any) {
    await session.abortTransaction();
    session.endSession();
    
    console.error(`❌ [CLIENT] Error eliminando cliente ${id}:`, error.message);
    res.status(500).json({ 
      message: 'Error interno del servidor',
      error: error.message 
    });
  }
};

// @desc    Get client zones
// @route   GET /api/clients/zones
// @access  Private
export const getZones = async (req: Request, res: Response) => {
  console.log('🔄 [CLIENT] Obteniendo zonas de clientes...');
  
  try {
    const zones = await Client.distinct('zone', { isActive: true });
    console.log(`✅ [CLIENT] Zonas encontradas: ${zones.length}`, zones);
    res.json(zones);
  } catch (error: any) {
    console.error('❌ [CLIENT] Error obteniendo zonas:', error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
}; 