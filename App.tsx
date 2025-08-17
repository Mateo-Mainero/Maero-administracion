import React, { useState, useMemo, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import type { View, Client, ClientGroup, PendingDelivery, ClientSheetEntry } from './types';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import Clients from './components/Clients';
import ClientDetail from './components/ClientDetail';
import SalesPanel from './components/SalesPanel';
import Suppliers from './components/Suppliers';
import Accounts from './components/Accounts';
import DeliveryPanel from './components/DeliveryPanel';
import Login from './components/Login';

import { mockClientGroups } from './services/mockData';
import { fetchClientGroups } from './services/clientGroupService';

export type UserRole = 'admin' | 'reparto';

interface CurrentUser {
  role: UserRole;
  username: string;
}

function App() {
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [clientGroups, setClientGroups] = useState<ClientGroup[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<number | null>(null);
  const [pendingDeliveries, setPendingDeliveries] = useState<PendingDelivery[]>([]);
  const [isAuthChecked, setIsAuthChecked] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    try {
      const storedUser = localStorage.getItem('currentUser');
      const token = localStorage.getItem('token');
      if (storedUser && token) {
        const parsedUser: CurrentUser = JSON.parse(storedUser);
        setCurrentUser(parsedUser);
        // Si el usuario está en la ruta raíz, redirigir según su rol
        if (location.pathname === '/') {
          navigate(parsedUser.role === 'admin' ? '/dashboard' : '/deliveries');
        }
      }
    } catch (error) {
      console.error("Failed to parse user from localStorage", error);
      localStorage.clear();
    } finally {
      setIsAuthChecked(true);
    }
  }, [navigate, location.pathname]);

  // Cargar grupos de clientes desde la API cuando el usuario esté autenticado
  useEffect(() => {
    const loadClientGroups = async () => {
      if (currentUser) {
        try {
          const groups = await fetchClientGroups();
          // Convertir el formato de la base de datos al formato del frontend
          const formattedGroups: ClientGroup[] = groups.map(group => ({
            id: group._id || group.id,
            name: group.name,
            clients: group.clients || []
          }));
          setClientGroups(formattedGroups);
        } catch (error) {
          console.error('Error cargando grupos de clientes:', error);
          // Si falla la API, usar datos mock como fallback
          setClientGroups(mockClientGroups);
        }
      }
    };

    loadClientGroups();
  }, [currentUser]);


  const handleLogin = (user: { role: UserRole, username: string, token: string }) => {
    const userData = { role: user.role, username: user.username };
    setCurrentUser(userData);
    localStorage.setItem('currentUser', JSON.stringify(userData));
    localStorage.setItem('token', user.token);
    navigate(user.role === 'admin' ? '/dashboard' : '/deliveries');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('currentUser');
    localStorage.removeItem('token');
    navigate('/');
  };

  const handleSetView = (newView: View, clientId?: number) => {
    if (clientId) {
      setSelectedClientId(clientId);
      navigate(`/client-detail/${clientId}`);
    } else {
      setSelectedClientId(null);
      navigate(`/${newView}`);
    }
  };

  const selectedClient = useMemo(() => {
    if (location.pathname.startsWith('/client-detail/') && selectedClientId) {
      for (const group of clientGroups) {
        const client = group.clients.find(c => c.id === selectedClientId);
        if (client) return client;
      }
    }
    return null;
  }, [location.pathname, selectedClientId, clientGroups]);
  
  const updateClient = (updatedClient: Client) => {
      setClientGroups(prevGroups => {
          return prevGroups.map(group => {
              const clientIndex = group.clients.findIndex(c => c.id === updatedClient.id);
              if (clientIndex === -1) return group; // Not in this group
              
              const newClients = [...group.clients];
              newClients[clientIndex] = updatedClient;
              return { ...group, clients: newClients };
          });
      });
  };

  const addSheetEntryToClient = (clientId: number, entry: ClientSheetEntry) => {
      setClientGroups(prevGroups => prevGroups.map(group => ({
          ...group,
          clients: group.clients.map(client => {
              if (client.id === clientId) {
                  return { ...client, sheet: [...client.sheet, entry] };
              }
              return client;
          })
      })));
  };

  if (!isAuthChecked) {
    return (
      <div className="d-flex justify-content-center align-items-center vh-100">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <Login onLogin={handleLogin} />;
  }

  // Función para verificar si una ruta es de administrador
  const isAdminRoute = (pathname: string) => {
    return ['/dashboard', '/clients', '/client-detail', '/employees', '/suppliers', '/accounts'].some(route => 
      pathname.startsWith(route)
    );
  };

  // Función para renderizar rutas protegidas
  const ProtectedRoute = ({ children, requireAdmin = false }: { children: React.ReactNode, requireAdmin?: boolean }) => {
    if (!currentUser) {
      return <Navigate to="/" replace />;
    }

    if (requireAdmin && currentUser.role === 'reparto') {
      return <Navigate to="/deliveries" replace />;
    }

    return <>{children}</>;
  };

  return (
    <>
      <Sidebar 
        currentView={location.pathname} 
        setView={handleSetView} 
        userRole={currentUser.role}
        onLogout={handleLogout}
        />
      <main className="flex-grow-1 p-4" style={{ overflowY: 'auto', maxHeight: '100vh' }}>
        <Routes>
          {/* Ruta raíz - Login */}
          <Route path="/" element={
            !currentUser ? <Login onLogin={handleLogin} /> : <Navigate to="/dashboard" replace />
          } />

          {/* Rutas protegidas para administradores */}
          <Route path="/dashboard" element={
            <ProtectedRoute requireAdmin={true}>
              <Dashboard pendingDeliveriesCount={pendingDeliveries.length} />
            </ProtectedRoute>
          } />

          <Route path="/clients" element={
            <ProtectedRoute requireAdmin={true}>
              <Clients 
                clientGroups={clientGroups} 
                setClientGroups={setClientGroups} 
                onSelectClient={(client) => handleSetView('client-detail', Number(client.id || client._id))} 
              />
            </ProtectedRoute>
          } />

          <Route path="/client-detail/:clientId" element={
            <ProtectedRoute requireAdmin={true}>
              {selectedClient ? (
                <ClientDetail 
                  client={selectedClient} 
                  setClient={updateClient} 
                  onBack={() => handleSetView('clients')} 
                />
              ) : (
                <Navigate to="/clients" replace />
              )}
            </ProtectedRoute>
          } />

          <Route path="/employees" element={
            <ProtectedRoute requireAdmin={true}>
              <SalesPanel 
                clientGroups={clientGroups}
                addSheetEntryToClient={addSheetEntryToClient}
                pendingDeliveries={pendingDeliveries}
                setPendingDeliveries={setPendingDeliveries}
              />
            </ProtectedRoute>
          } />

          <Route path="/suppliers" element={
            <ProtectedRoute requireAdmin={true}>
              <Suppliers />
            </ProtectedRoute>
          } />

          <Route path="/accounts" element={
            <ProtectedRoute requireAdmin={true}>
              <Accounts />
            </ProtectedRoute>
          } />

          {/* Rutas para repartidores */}
          <Route path="/deliveries" element={
            <ProtectedRoute>
              <DeliveryPanel 
                clientGroups={clientGroups} 
                setPendingDeliveries={setPendingDeliveries} 
              />
            </ProtectedRoute>
          } />

          {/* Ruta por defecto - redirigir a dashboard */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </main>
    </>
  );
}

export default App;