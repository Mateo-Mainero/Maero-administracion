import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

interface SidebarProps {
  currentView: string;
  setView: (view: string) => void;
  userRole: 'admin' | 'reparto';
  onLogout: () => void;
}

const adminNavItems = [
  { view: '/dashboard', icon: 'fa-solid fa-chart-pie', label: 'Dashboard' },
  { view: '/clients', icon: 'fa-solid fa-users', label: 'Clientes' },
  { view: '/employees', icon: 'fa-solid fa-cash-register', label: 'Ventas' },
  { view: '/suppliers', icon: 'fa-solid fa-truck-fast', label: 'Proveedores' },
  { view: '/accounts', icon: 'fa-solid fa-file-invoice-dollar', label: 'Estado de Cuentas' },
];

const repartoNavItems = [
    { view: '/deliveries', icon: 'fa-solid fa-dolly', label: 'Panel de Reparto' },
];


const Sidebar: React.FC<SidebarProps> = ({ currentView, setView, userRole, onLogout }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const navItems = userRole === 'admin' ? adminNavItems : repartoNavItems;
  const userName = userRole === 'admin' ? 'Karina Maero' : 'Repartidor';

  return (
    <aside className="bg-white p-3 d-flex flex-column flex-shrink-0 sidebar" style={{ width: '280px' }}>
      <a href="#" className="d-flex align-items-center mb-3 mb-md-0 me-md-auto text-dark text-decoration-none" onClick={(e) => { e.preventDefault(); if (userRole === 'admin') navigate('/dashboard'); }}>
        <i className="fa-solid fa-gears fs-4 me-2"></i>
        <span className="fs-4">B&GSystems</span>
      </a>
      <hr />
      <ul className="nav nav-pills flex-column mb-auto">
        {navItems.map(item => (
          <li className="nav-item" key={item.view}>
            <a
              href="#"
              className={`nav-link d-flex align-items-center ${location.pathname === item.view ? 'active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                navigate(item.view);
              }}
            >
              <i className={`${item.icon} fa-fw me-3`}></i> {item.label}
            </a>
          </li>
        ))}
      </ul>
      <hr />
      <div className="dropdown">
        <a href="#" className="d-flex align-items-center text-dark text-decoration-none dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false">
          <img src={`https://i.pravatar.cc/40?u=${userRole}`} alt="" width="32" height="32" className="rounded-circle me-2" />
          <strong>{userName}</strong>
        </a>
        <ul className="dropdown-menu dropdown-menu-dark text-small shadow">
          <li><a className="dropdown-item" href="#">Settings</a></li>
          <li><a className="dropdown-item" href="#">Profile</a></li>
          <li><hr className="dropdown-divider" /></li>
          <li><a className="dropdown-item" href="#" onClick={(e) => { e.preventDefault(); onLogout(); }}>Cerrar Sesión</a></li>
        </ul>
      </div>
    </aside>
  );
};

export default Sidebar;