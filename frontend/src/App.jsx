import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './components/Login/Login';
import ProtectedRoute from './components/ProtectedRoute/ProtectedRoute';
import Navigation from './components/Navigation/Navigation';
import './App.css';

// Componentes de Dashboard (placeholder por ahora)
const AdminDashboard = () => (
  <div className="dashboard">
    <h1>👑 Dashboard Administrador</h1>
    <p>Bienvenido al panel de administración del sistema frigorífico</p>
    <div className="dashboard-stats">
      <div className="stat-card">
        <h3>📊 Estadísticas</h3>
        <p>Panel de control completo</p>
      </div>
    </div>
  </div>
);

const RepartoDashboard = ({ username }) => (
  <div className="dashboard">
    <h1>🚚 Dashboard Reparto: {username}</h1>
    <p>Bienvenido a tu panel de reparto</p>
    <div className="dashboard-stats">
      <div className="stat-card">
        <h3>📋 Planillas</h3>
        <p>Gestiona tus planillas de ventas</p>
      </div>
    </div>
  </div>
);

// Layout con navegación
const AppLayout = ({ children }) => (
  <div className="app-layout">
    <Navigation />
    <main className="main-content">
      {children}
    </main>
  </div>
);

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          {/* Ruta de login */}
          <Route path="/login" element={<Login />} />
          
          {/* Rutas de Admin */}
          <Route path="/admin" element={
            <ProtectedRoute requiredRole="admin">
              <AppLayout>
                <AdminDashboard />
              </AppLayout>
            </ProtectedRoute>
          } />
          
          {/* Rutas de Admin con subrutas */}
          <Route path="/admin/*" element={
            <ProtectedRoute requiredRole="admin">
              <AppLayout>
                <AdminDashboard />
              </AppLayout>
            </ProtectedRoute>
          } />
          
          {/* Rutas de Reparto con username específico */}
          <Route path="/reparto/:username" element={
            <ProtectedRoute requiredRole="reparto">
              <AppLayout>
                <RepartoDashboard username="Usuario" />
              </AppLayout>
            </ProtectedRoute>
          } />
          
          {/* Subrutas de Reparto */}
          <Route path="/reparto/:username/*" element={
            <ProtectedRoute requiredRole="reparto">
              <AppLayout>
                <RepartoDashboard username="Usuario" />
              </AppLayout>
            </ProtectedRoute>
          } />
          
          {/* Ruta por defecto - redirigir a login */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          
          {/* Ruta para usuarios no autorizados */}
          <Route path="/unauthorized" element={
            <div className="unauthorized">
              <h1>🚫 Acceso No Autorizado</h1>
              <p>No tienes permisos para acceder a esta sección.</p>
              <button onClick={() => window.history.back()}>Volver</button>
            </div>
          } />
          
          {/* Ruta 404 */}
          <Route path="*" element={
            <div className="not-found">
              <h1>🔍 Página No Encontrada</h1>
              <p>La página que buscas no existe.</p>
              <button onClick={() => window.history.back()}>Volver</button>
            </div>
          } />
        </Routes>
      </div>
    </Router>
  );
}

export default App; 