import { Request, Response } from 'express';
import ClientGroup from '../models/ClientGroup.model';
import Client from '../models/Client.model';

// @desc    Get all client groups
// @route   GET /api/client-groups
// @access  Private
export const getClientGroups = async (req: Request, res: Response) => {
  console.log('🔄 [CLIENT_GROUP] Obteniendo lista de grupos de clientes...');
  
  try {
    const groups = await ClientGroup.find({ isActive: true }).sort({ name: 1 });
    console.log(`✅ [CLIENT_GROUP] Grupos encontrados: ${groups.length}`);
    res.json(groups);
  } catch (error: any) {
    console.error('❌ [CLIENT_GROUP] Error obteniendo grupos:', error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Get single client group
// @route   GET /api/client-groups/:id
// @access  Private
export const getClientGroup = async (req: Request, res: Response) => {
  const { id } = req.params;
  console.log(`🔄 [CLIENT_GROUP] Buscando grupo con ID: ${id}`);
  
  try {
    const group = await ClientGroup.findById(id);
    
    if (!group) {
      console.log(`❌ [CLIENT_GROUP] Grupo no encontrado: ${id}`);
      return res.status(404).json({ message: 'Grupo no encontrado' });
    }

    console.log(`✅ [CLIENT_GROUP] Grupo encontrado: ${group.name}`);
    res.json(group);
  } catch (error: any) {
    console.error(`❌ [CLIENT_GROUP] Error obteniendo grupo ${id}:`, error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Create new client group
// @route   POST /api/client-groups
// @access  Private
export const createClientGroup = async (req: Request, res: Response) => {
  console.log('🔄 [CLIENT_GROUP] Creando nuevo grupo...');
  console.log('📝 [CLIENT_GROUP] Datos del grupo:', req.body);
  
  try {
    const { name, description } = req.body;

    // Verificar si ya existe un grupo con el mismo nombre
    const existingGroup = await ClientGroup.findOne({ name: name.trim(), isActive: true });
    if (existingGroup) {
      console.log(`⚠️ [CLIENT_GROUP] Ya existe un grupo con el nombre: ${name}`);
      return res.status(400).json({ message: 'Ya existe un grupo con ese nombre' });
    }

    const group = new ClientGroup({
      name: name.trim(),
      description: description?.trim(),
      clients: []
    });

    await group.save();
    console.log(`✅ [CLIENT_GROUP] Grupo creado exitosamente: ${group.name} (ID: ${group._id})`);

    res.status(201).json(group);
  } catch (error: any) {
    console.error('❌ [CLIENT_GROUP] Error creando grupo:', error.message);
    if (error.name === 'ValidationError') {
      console.log('⚠️ [CLIENT_GROUP] Errores de validación:', error.errors);
      return res.status(400).json({ message: 'Datos de grupo inválidos', errors: error.errors });
    }
    if (error.code === 11000) {
      console.log('⚠️ [CLIENT_GROUP] Nombre duplicado:', error.keyValue);
      return res.status(400).json({ message: 'Ya existe un grupo con ese nombre' });
    }
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Add client to group
// @route   POST /api/client-groups/:groupId/clients
// @access  Private
export const addClientToGroup = async (req: Request, res: Response) => {
  const { groupId } = req.params;
  const { clientId } = req.body;
  
  console.log(`🔄 [CLIENT_GROUP] Agregando cliente ${clientId} al grupo ${groupId}...`);
  
  try {
    // Verificar que el grupo existe
    const group = await ClientGroup.findById(groupId);
    if (!group) {
      console.log(`❌ [CLIENT_GROUP] Grupo no encontrado: ${groupId}`);
      return res.status(404).json({ message: 'Grupo no encontrado' });
    }

    // Verificar que el cliente existe
    const client = await Client.findById(clientId);
    if (!client) {
      console.log(`❌ [CLIENT_GROUP] Cliente no encontrado: ${clientId}`);
      return res.status(404).json({ message: 'Cliente no encontrado' });
    }

    // Verificar si el cliente ya está en el grupo
    if (group.clients.includes(client._id)) {
      console.log(`ℹ️ [CLIENT_GROUP] El cliente ya está en el grupo`);
      return res.status(400).json({ message: 'El cliente ya está en este grupo' });
    }

    // Agregar el cliente al grupo
    group.clients.push(client._id);
    await group.save();

    // Actualizar la referencia del grupo en el cliente
    client.group = group._id;
    await client.save();

    console.log(`✅ [CLIENT_GROUP] Cliente agregado al grupo exitosamente`);
    res.status(200).json({
      message: 'Cliente agregado al grupo exitosamente',
      group,
      client
    });
  } catch (error: any) {
    console.error('❌ [CLIENT_GROUP] Error agregando cliente al grupo:', error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Remove client from group
// @route   DELETE /api/client-groups/:groupId/clients/:clientId
// @access  Private
export const removeClientFromGroup = async (req: Request, res: Response) => {
  const { groupId, clientId } = req.params;
  
  console.log(`🔄 [CLIENT_GROUP] Eliminando cliente ${clientId} del grupo ${groupId}...`);
  
  try {
    // Verificar que el grupo existe
    const group = await ClientGroup.findById(groupId);
    if (!group) {
      console.log(`❌ [CLIENT_GROUP] Grupo no encontrado: ${groupId}`);
      return res.status(404).json({ message: 'Grupo no encontrado' });
    }

    // Verificar que el cliente existe
    const client = await Client.findById(clientId);
    if (!client) {
      console.log(`❌ [CLIENT_GROUP] Cliente no encontrado: ${clientId}`);
      return res.status(404).json({ message: 'Cliente no encontrado' });
    }

    // Verificar si el cliente está en el grupo
    const clientIndex = group.clients.indexOf(client._id);
    if (clientIndex === -1) {
      console.log(`ℹ️ [CLIENT_GROUP] El cliente no está en este grupo`);
      return res.status(400).json({ message: 'El cliente no está en este grupo' });
    }

    // Eliminar el cliente del grupo
    group.clients.splice(clientIndex, 1);
    await group.save();

    // Eliminar la referencia del grupo en el cliente
    client.group = undefined;
    await client.save();

    console.log(`✅ [CLIENT_GROUP] Cliente eliminado del grupo exitosamente`);
    res.status(200).json({
      message: 'Cliente eliminado del grupo exitosamente',
      group,
      client
    });
  } catch (error: any) {
    console.error('❌ [CLIENT_GROUP] Error eliminando cliente del grupo:', error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Get clients in group
// @route   GET /api/client-groups/:groupId/clients
// @access  Private
export const getGroupClients = async (req: Request, res: Response) => {
  const { groupId } = req.params;
  
  console.log(`🔄 [CLIENT_GROUP] Obteniendo clientes del grupo ${groupId}...`);
  
  try {
    const group = await ClientGroup.findById(groupId)
      .populate('clients')
      .exec();
    
    if (!group) {
      console.log(`❌ [CLIENT_GROUP] Grupo no encontrado: ${groupId}`);
      return res.status(404).json({ message: 'Grupo no encontrado' });
    }

    console.log(`✅ [CLIENT_GROUP] Se encontraron ${group.clients.length} clientes en el grupo`);
    res.status(200).json({
      count: group.clients.length,
      clients: group.clients
    });
  } catch (error: any) {
    console.error('❌ [CLIENT_GROUP] Error obteniendo clientes del grupo:', error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Update client group
// @route   PUT /api/client-groups/:id
// @access  Private
export const updateClientGroup = async (req: Request, res: Response) => {
  const { id } = req.params;
  console.log(`🔄 [CLIENT_GROUP] Actualizando grupo con ID: ${id}`);
  console.log('📝 [CLIENT_GROUP] Datos de actualización:', req.body);
  
  try {
    const { name, description, isActive } = req.body;

    // Si se está cambiando el nombre, verificar que no exista otro grupo con el mismo nombre
    if (name) {
      const existingGroup = await ClientGroup.findOne({ 
        name: name.trim(), 
        isActive: true, 
        _id: { $ne: id } 
      });
      if (existingGroup) {
        console.log(`⚠️ [CLIENT_GROUP] Ya existe otro grupo con el nombre: ${name}`);
        return res.status(400).json({ message: 'Ya existe otro grupo con ese nombre' });
      }
    }

    const group = await ClientGroup.findByIdAndUpdate(
      id,
      { 
        name: name?.trim(), 
        description: description?.trim(), 
        isActive 
      },
      { new: true, runValidators: true }
    );

    if (!group) {
      console.log(`❌ [CLIENT_GROUP] Grupo no encontrado para actualizar: ${id}`);
      return res.status(404).json({ message: 'Grupo no encontrado' });
    }

    console.log(`✅ [CLIENT_GROUP] Grupo actualizado exitosamente: ${group.name}`);
    res.json(group);
  } catch (error: any) {
    console.error(`❌ [CLIENT_GROUP] Error actualizando grupo ${id}:`, error.message);
    if (error.name === 'ValidationError') {
      console.log('⚠️ [CLIENT_GROUP] Errores de validación:', error.errors);
      return res.status(400).json({ message: 'Datos de grupo inválidos', errors: error.errors });
    }
    if (error.code === 11000) {
      console.log('⚠️ [CLIENT_GROUP] Nombre duplicado:', error.keyValue);
      return res.status(400).json({ message: 'Ya existe otro grupo con ese nombre' });
    }
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

// @desc    Delete client group (soft delete)
// @route   DELETE /api/client-groups/:id
// @access  Private (Admin only)
export const deleteClientGroup = async (req: Request, res: Response) => {
  const { id } = req.params;
  console.log(`🔄 [CLIENT_GROUP] Eliminando grupo con ID: ${id}`);
  
  try {
    const group = await ClientGroup.findByIdAndUpdate(
      id,
      { isActive: false },
      { new: true }
    );

    if (!group) {
      console.log(`❌ [CLIENT_GROUP] Grupo no encontrado para eliminar: ${id}`);
      return res.status(404).json({ message: 'Grupo no encontrado' });
    }

    console.log(`✅ [CLIENT_GROUP] Grupo eliminado (soft delete): ${group.name}`);
    res.json({ message: 'Grupo eliminado correctamente' });
  } catch (error: any) {
    console.error(`❌ [CLIENT_GROUP] Error eliminando grupo ${id}:`, error.message);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};
