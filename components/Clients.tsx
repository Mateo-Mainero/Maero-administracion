import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Client, ClientGroup } from '../types';
import { createClientGroup, deleteClientGroup } from '../services/clientGroupService';
import { parseAndTransformExcel, exportClientsToExcel } from '../services/excelService';
import { Button, Modal, Form, Alert } from 'react-bootstrap';

// Declaración global para Bootstrap
declare global {
  interface Window {
    bootstrap: any;
  }
}

interface StatusMessage {
  type: 'success' | 'error' | 'info';
  message: string;
}

interface ClientsProps {
  clientGroups: ClientGroup[];
  setClientGroups: (groups: ClientGroup[]) => void;
  onSelectClient?: (client: Client) => void;
}

const Clients: React.FC<ClientsProps> = ({ clientGroups, setClientGroups, onSelectClient }) => {
  // Estados para manejar la búsqueda y filtrado
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<ClientGroup | null>(null);
  const [status, setStatus] = useState<StatusMessage | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  
  // Estados para los modales
  const [showCreateGroupModal, setShowCreateGroupModal] = useState(false);
  const [showImportGroupModal, setShowImportGroupModal] = useState(false);
  const [showCreateClientModal, setShowCreateClientModal] = useState(false);
  
  // Estados para formularios
  const [newGroupName, setNewGroupName] = useState('');
  const [importGroupName, setImportGroupName] = useState('');
  const importFileInputRef = useRef<HTMLInputElement>(null);
  
  // Estado para el nuevo cliente
  const [newClient, setNewClient] = useState<Omit<Client, 'id' | '_id'>>({ 
    name: '', 
    contact: '', 
    email: '', 
    phone: '', 
    businessName: '', 
    address: '', 
    zone: '', 
    notes: ''
  });
  
  // Referencias para los modales
  const createGroupModalRef = useRef<HTMLDivElement>(null);
  const importModalRef = useRef<HTMLDivElement>(null);
  const createClientModalRef = useRef<HTMLDivElement>(null);

  // Efecto para inicializar los modales de Bootstrap
  useEffect(() => {
    if (typeof window !== 'undefined' && window.bootstrap) {
      // Bootstrap ya está cargado via CDN
      console.log('Bootstrap disponible');
    }
  }, []);

  // Función para filtrar grupos
  const getFilteredGroups = useCallback(() => {
    return clientGroups.filter(group => 
      group.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [clientGroups, searchTerm]);

  // Función para filtrar clientes
  const getFilteredClients = useCallback(() => {
    if (!selectedGroup) return [];
    return selectedGroup.clients?.filter(client => 
      client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client.phone?.toLowerCase().includes(searchTerm.toLowerCase())
    ) || [];
  }, [selectedGroup, searchTerm]);

  const filteredGroups = getFilteredGroups();
  const filteredClients = getFilteredClients();

  // Manejadores de eventos
  const handleCreateShow = () => setShowCreateGroupModal(true);
  const handleImportShow = () => setShowImportGroupModal(true);
  const handleCloseCreate = () => setShowCreateGroupModal(false);
  const handleCloseImport = () => setShowImportGroupModal(false);

  // Crear un nuevo grupo
  const handleConfirmCreateGroup = async (name: string) => {
    if (!name.trim()) {
      setStatus({ type: 'error', message: 'El nombre de la carpeta no puede estar vacío' });
      return;
    }

    try {
      setIsSubmitting(true);
      const newGroup = await createClientGroup(name);
      setClientGroups([...clientGroups, newGroup]);
      setStatus({ type: 'success', message: 'Carpeta creada exitosamente' });
      setNewGroupName('');
      setShowCreateClientModal(false);
    } catch (error) {
      console.error('Error creating group:', error);
      setStatus({ 
        type: 'error', 
        message: error instanceof Error ? error.message : 'Error al crear la carpeta' 
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Manejar eliminación de un cliente
  const handleDeleteClient = async (clientId: string | number) => {
    if (!selectedGroup) return;
    
    if (!window.confirm('¿Está seguro de eliminar este cliente?')) {
      return;
    }

    try {
      // Aquí iría la llamada a la API para eliminar el cliente
      // await deleteClient(clientId);
      
      // Actualizar el estado local
      const updatedGroups = clientGroups.map(group => {
        if (group._id === selectedGroup._id || group.id === selectedGroup.id) {
          return {
            ...group,
            clients: group.clients?.filter(c => {
            const cId = c._id || c.id;
            return cId !== clientId && String(cId) !== String(clientId);
          }) || []
          };
        }
        return group;
      });

      setClientGroups(updatedGroups);
      setStatus({ type: 'success', message: 'Cliente eliminado exitosamente' });
    } catch (error) {
      console.error('Error deleting client:', error);
      setStatus({ 
        type: 'error', 
        message: error instanceof Error ? error.message : 'Error al eliminar el cliente' 
      });
    }
  };

  // Manejar la importación de clientes desde Excel
  const handleImportExcel = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const fileInput = importFileInputRef.current?.files?.[0];
    if (!fileInput) {
      setStatus({ type: 'error', message: 'Seleccione un archivo para importar' });
      return;
    }

    try {
      setIsImporting(true);
      const clients = await parseAndTransformExcel(fileInput);
      
      if (clients.length === 0) {
        setStatus({ type: 'error', message: 'El archivo está vacío o no tiene el formato correcto' });
        return;
      }

      // Actualizar el estado local con los clientes importados
      const updatedGroups = clientGroups.map(group => {
        const gId = group._id || group.id;
        const selectedId = selectedGroup?._id || selectedGroup?.id;
        if (gId === selectedId || String(gId) === String(selectedId)) {
          return {
            ...group,
            clients: [...(group.clients || []), ...clients]
          };
        }
        return group;
      });
      
      setClientGroups(updatedGroups);
      setStatus({ 
        type: 'success', 
        message: `Se importaron ${clients.length} clientes exitosamente` 
      });
      
      // Limpiar el formulario
      if (importFileInputRef.current) {
        importFileInputRef.current.value = '';
      }
      setImportGroupName('');
      
      // Cerrar el modal de importación
      setShowImportGroupModal(false);
    } catch (error) {
      console.error('Error importing clients:', error);
      setStatus({ 
        type: 'error', 
        message: error instanceof Error ? error.message : 'Error al importar clientes' 
      });
    } finally {
      setIsImporting(false);
    }
  };

  // Manejar la eliminación de un grupo
  const handleDeleteGroup = async (groupId: string | number) => {
    if (!window.confirm('¿Está seguro de eliminar esta carpeta y todos sus clientes?')) {
      return;
    }

    try {
      await deleteClientGroup(String(groupId));
      
      // Actualizar el estado local
      const updatedGroups = clientGroups.filter(group => {
        const gId = group._id || group.id;
        return gId !== groupId && String(gId) !== String(groupId);
      });
      setClientGroups(updatedGroups);
      
      // Si el grupo eliminado estaba seleccionado, limpiar la selección
      if (selectedGroup) {
        const selectedId = selectedGroup._id || selectedGroup.id;
        if (selectedId === groupId || String(selectedId) === String(groupId)) {
          setSelectedGroup(null);
        }
      }
      
      setStatus({ type: 'success', message: 'Carpeta eliminada exitosamente' });
    } catch (error) {
      console.error('Error deleting group:', error);
      setStatus({ 
        type: 'error', 
        message: error instanceof Error ? error.message : 'Error al eliminar la carpeta' 
      });
    }
  };

  // Exportar clientes a Excel
  const handleExportExcel = async () => {
    if (!selectedGroup) {
      setStatus({ type: 'error', message: 'Seleccione una carpeta para exportar' });
      return;
    }
    
    try {
      await exportClientsToExcel(selectedGroup.clients || [], selectedGroup.name);
      setStatus({ type: 'success', message: 'Clientes exportados exitosamente' });
    } catch (error) {
      console.error('Error exporting clients:', error);
      setStatus({
        type: 'error',
        message: error instanceof Error ? error.message : 'Error al exportar clientes'
      });
    }
  };

  // Función para manejar cambios en los inputs del cliente
  const handleClientInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setNewClient(prev => ({ ...prev, [name]: value }));
  };

  // Función para crear un nuevo cliente
  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedGroup || !newClient.name.trim()) {
      setStatus({ type: 'error', message: 'El nombre del cliente es obligatorio' });
      return;
    }

    try {
      setIsSubmitting(true);
      
      // Aquí iría la llamada a la API para crear el cliente
      // const createdClient = await createClient({ ...newClient, groupId: selectedGroup._id });
      
      // Por ahora, simulamos la creación
      const createdClient: Client = {
        _id: Date.now().toString(),
        id: Date.now(),
        ...newClient
      };

      // Actualizar el estado local
      const updatedGroups = clientGroups.map(group => {
        const gId = group._id || group.id;
        const selectedId = selectedGroup._id || selectedGroup.id;
        if (gId === selectedId || String(gId) === String(selectedId)) {
          return {
            ...group,
            clients: [...(group.clients || []), createdClient]
          };
        }
        return group;
      });

      setClientGroups(updatedGroups);
      setStatus({ type: 'success', message: 'Cliente creado exitosamente' });
      
      // Limpiar el formulario
      setNewClient({
        name: '', 
        contact: '', 
        email: '', 
        phone: '', 
        businessName: '', 
        address: '', 
        zone: '', 
        notes: ''
      });
      
      // Cerrar el modal
      setShowCreateClientModal(false);
    } catch (error) {
      console.error('Error creating client:', error);
      setStatus({ 
        type: 'error', 
        message: error instanceof Error ? error.message : 'Error al crear el cliente' 
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Renderizar la lista de grupos
  const renderGroupList = () => {
    if (filteredGroups.length === 0) {
      return (
        <div className="alert alert-info">
          No hay carpetas disponibles. Crea una nueva carpeta para comenzar.
        </div>
      );
    }

    return (
      <div className="list-group">
        {filteredGroups.map(group => (
          <div 
            key={group._id || group.id} 
            className={`list-group-item list-group-item-action d-flex justify-content-between align-items-center ${
              selectedGroup && (() => {
                const gId = group._id || group.id;
                const selectedId = selectedGroup._id || selectedGroup.id;
                return gId === selectedId || String(gId) === String(selectedId);
              })() ? 'active' : ''
            }`}
            onClick={() => {
              setSelectedGroup(group);
              setSearchTerm('');
            }}
            style={{ cursor: 'pointer' }}
          >
            <div>
              <i className="bi bi-folder me-2"></i>
              {group.name}
              <span className="badge bg-secondary rounded-pill ms-2">
                {group.clients?.length || 0}
              </span>
            </div>
            <div>
              <button 
                className="btn btn-sm btn-outline-danger"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeleteGroup(group._id || group.id);
                }}
              >
                <i className="fas fa-trash"></i>
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  };

  // Renderizar la lista de clientes
  const renderClientList = () => {
    if (!selectedGroup) {
      return (
        <div className="alert alert-info">
          Selecciona una carpeta para ver los clientes o crea una nueva carpeta.
        </div>
      );
    }

    if (filteredClients.length === 0) {
      return (
        <div className="alert alert-warning">
          No hay clientes en esta carpeta. {searchTerm ? 'No se encontraron coincidencias.' : 'Agrega un nuevo cliente para comenzar.'}
        </div>
      );
    }

    return (
      <div className="table-responsive">
        <table className="table table-hover">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Contacto</th>
              <th>Email</th>
              <th>Teléfono</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filteredClients.map(client => (
              <tr 
                key={client._id || client.id}
                style={{ cursor: 'pointer' }}
                onClick={() => onSelectClient?.(client)}
              >
                <td>{client.name}</td>
                <td>{client.contact || '-'}</td>
                <td>{client.email || '-'}</td>
                <td>{client.phone || '-'}</td>
                <td>
                  <button 
                    className="btn btn-sm btn-outline-danger"
                    onClick={(e) => {
                      e.stopPropagation();
                      const clientId = client._id || client.id;
                      handleDeleteClient(clientId);
                    }}
                  >
                    <i className="bi bi-trash"></i>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  // Efecto para inicializar Bootstrap tooltips
  useEffect(() => {
    // Inicializar tooltips de Bootstrap
    if (typeof window !== 'undefined' && window.bootstrap) {
      const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
      tooltipTriggerList.map(function (tooltipTriggerEl: any) {
        return new window.bootstrap.Tooltip(tooltipTriggerEl);
      });
    }
  }, []);

  // Renderizar el componente principal
  return (
    <div className="container-fluid py-4">
      {status && (
        <div className={`alert alert-${status.type} alert-dismissible fade show`} role="alert">
          {status.message}
          <button type="button" className="btn-close" onClick={() => setStatus(null)}></button>
        </div>
      )}

      <div className="row">
        <div className="col-12">
          <div className="d-flex justify-content-between align-items-center mb-4">
            <h2>Carpetas de Clientes</h2>
            <div>
              <button 
                className="btn btn-primary me-2" 
                data-bs-toggle="modal" 
                data-bs-target="#createGroupModal"
              >
                <i className="fa-solid fa-folder-plus me-2"></i>Nueva Carpeta
              </button>
              <button 
                className="btn btn-outline-secondary" 
                data-bs-toggle="modal" 
                data-bs-target="#importModal"
              >
                <i className="fa-solid fa-file-import me-2"></i>Importar Excel
              </button>
            </div>
          </div>

          <div className="card border-0 shadow-sm">
            <div className="card-body">
              <div className="mb-3">
                <input
                  type="text"
                  className="form-control"
                  placeholder="Buscar carpetas..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              {renderGroupList()}
            </div>
          </div>
        </div>
      </div>

      {selectedGroup && (
        <div className="row mt-4">
          <div className="col-12">
            <div className="d-flex justify-content-between align-items-center mb-4">
              <button 
                className="btn btn-sm btn-success me-2"
                onClick={() => setShowCreateClientModal(true)}
              >
                <i className="bi bi-plus-lg me-2"></i>Agregar Cliente
              </button>
              <button 
                className="btn btn-sm btn-outline-secondary"
                onClick={handleExportExcel}
              >
                <i className="bi bi-file-earmark-excel me-2"></i>Exportar a Excel
              </button>
            </div>

            {renderClientList()}
          </div>
        </div>
      )}

      {/* Modal para crear grupo */}
      <Modal show={showCreateGroupModal} onHide={handleCloseCreate}>
        <Modal.Header closeButton>
          <Modal.Title>Crear Nueva Carpeta</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group>
              <Form.Label>Nombre de la Carpeta</Form.Label>
              <Form.Control
                type="text"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="Ingrese el nombre de la carpeta"
              />
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseCreate}>
            Cancelar
          </Button>
          <Button 
            variant="primary" 
            onClick={() => handleConfirmCreateGroup(newGroupName)}
            disabled={!newGroupName.trim() || isSubmitting}
          >
            {isSubmitting ? 'Creando...' : 'Crear Carpeta'}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Modal para importar Excel */}
      <Modal show={showImportGroupModal} onHide={handleCloseImport}>
        <Modal.Header closeButton>
          <Modal.Title>Importar Clientes desde Excel</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form onSubmit={handleImportExcel}>
            <Form.Group className="mb-3">
              <Form.Label>Nombre de la Carpeta</Form.Label>
              <Form.Control
                type="text"
                value={importGroupName}
                onChange={(e) => setImportGroupName(e.target.value)}
                placeholder="Ingrese el nombre de la carpeta"
                required
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Archivo Excel</Form.Label>
              <Form.Control
                type="file"
                ref={importFileInputRef}
                accept=".xlsx,.xls"
                required
              />
            </Form.Group>
            <div className="d-grid">
              <Button 
                type="submit" 
                variant="primary"
                disabled={isImporting || !importGroupName.trim()}
              >
                {isImporting ? 'Importando...' : 'Importar'}
              </Button>
            </div>
          </Form>
        </Modal.Body>
      </Modal>

      {/* Modal para crear cliente */}
      <Modal show={showCreateClientModal} onHide={() => setShowCreateClientModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>Crear Nuevo Cliente</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form onSubmit={handleCreateClient}>
            <div className="row">
              <div className="col-md-6">
                <div className="mb-3">
                  <label htmlFor="clientNameInput" className="form-label">Nombre del Cliente *</label>
                  <input
                    type="text"
                    className="form-control"
                    id="clientNameInput"
                    name="name"
                    value={newClient.name}
                    onChange={handleClientInputChange}
                    required
                    disabled={isSubmitting}
                  />
                </div>
                <div className="mb-3">
                  <label htmlFor="clientContactInput" className="form-label">Persona de Contacto</label>
                  <input
                    type="text"
                    className="form-control"
                    id="clientContactInput"
                    name="contact"
                    value={newClient.contact}
                    onChange={handleClientInputChange}
                    disabled={isSubmitting}
                  />
                </div>
                <div className="mb-3">
                  <label htmlFor="clientEmailInput" className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-control"
                    id="clientEmailInput"
                    name="email"
                    value={newClient.email}
                    onChange={handleClientInputChange}
                    disabled={isSubmitting}
                  />
                </div>
                <div className="mb-3">
                  <label htmlFor="clientPhoneInput" className="form-label">Teléfono</label>
                  <input
                    type="tel"
                    className="form-control"
                    id="clientPhoneInput"
                    name="phone"
                    value={newClient.phone}
                    onChange={handleClientInputChange}
                    disabled={isSubmitting}
                  />
                </div>
              </div>
              <div className="col-md-6">
                <div className="mb-3">
                  <label htmlFor="clientBusinessInput" className="form-label">Razón Social</label>
                  <input
                    type="text"
                    className="form-control"
                    id="clientBusinessInput"
                    name="businessName"
                    value={newClient.businessName}
                    onChange={handleClientInputChange}
                    disabled={isSubmitting}
                  />
                </div>
                <div className="mb-3">
                  <label htmlFor="clientAddressInput" className="form-label">Dirección</label>
                  <input
                    type="text"
                    className="form-control"
                    id="clientAddressInput"
                    name="address"
                    value={newClient.address}
                    onChange={handleClientInputChange}
                    disabled={isSubmitting}
                  />
                </div>
                <div className="mb-3">
                  <label htmlFor="clientZoneInput" className="form-label">Zona</label>
                  <input
                    type="text"
                    className="form-control"
                    id="clientZoneInput"
                    name="zone"
                    value={newClient.zone}
                    onChange={handleClientInputChange}
                    disabled={isSubmitting}
                  />
                </div>
                <div className="mb-3">
                  <label htmlFor="clientNotesInput" className="form-label">Notas</label>
                  <textarea
                    className="form-control"
                    id="clientNotesInput"
                    name="notes"
                    rows={3}
                    value={newClient.notes}
                    onChange={handleClientInputChange}
                    disabled={isSubmitting}
                  />
                </div>
              </div>
            </div>
            <div className="alert alert-info mt-3">
              <i className="fa-solid fa-info-circle me-2"></i>
              <strong>Nota:</strong> Solo el nombre del cliente es obligatorio. Los demás campos son opcionales.
            </div>
            <div className="modal-footer">
              <button 
                type="button" 
                className="btn btn-secondary" 
                onClick={() => setShowCreateClientModal(false)}
                disabled={isSubmitting}
              >
                Cancelar
              </button>
              <button 
                type="submit" 
                className="btn btn-success" 
                disabled={!selectedGroup || isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                    Creando...
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-plus me-2"></i>
                    Crear Cliente
                  </>
                )}
              </button>
            </div>
          </Form>
        </Modal.Body>
      </Modal>
    </div>
  );
};

export default Clients;