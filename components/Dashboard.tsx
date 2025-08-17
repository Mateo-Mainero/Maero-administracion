import React from 'react';
import { formatNumber } from '../services/formatService';

const Card = ({ title, value, icon, color }: { title: string, value: string, icon: string, color: string }) => (
  <div className="col">
    <div className="card h-100 border-0 soft-shadow">
      <div className="card-body">
        <div className="d-flex justify-content-between align-items-center">
          <div>
            <h6 className="card-subtitle mb-2 text-muted">{title}</h6>
            <h5 className="card-title fs-4 fw-bold">{value}</h5>
          </div>
          <div className={`fs-2 ${color}`}>
            <i className={icon}></i>
          </div>
        </div>
      </div>
    </div>
  </div>
);

interface DashboardProps {
    pendingDeliveriesCount: number;
}

const Dashboard: React.FC<DashboardProps> = ({ pendingDeliveriesCount }) => {
  return (
    <div>
      <h1 className="h2 mb-4">Dashboard</h1>
      <div className="row row-cols-1 row-cols-md-2 row-cols-xl-4 g-4 mb-4">
        <Card title="Ventas de Hoy" value={`$${formatNumber(1345.50)}`} icon="fa-solid fa-calendar-day" color="text-success" />
        <Card title="Ventas del Mes" value={`$${formatNumber(25780.00)}`} icon="fa-solid fa-chart-line" color="text-primary" />
        <Card title="Ticket Promedio" value={`$${formatNumber(185.20)}`} icon="fa-solid fa-receipt" color="text-info" />
        <Card title="Pendientes de Aprobación" value={pendingDeliveriesCount.toString()} icon="fa-solid fa-hourglass-half" color="text-warning" />
      </div>
      <div className="row g-4">
        <div className="col-lg-7">
          <div className="card border-0 h-100 soft-shadow">
            <div className="card-body">
              <h5 className="card-title">Resumen de Ventas</h5>
              <p className="card-text text-muted small">Gráfico de ejemplo de ventas en los últimos 6 meses.</p>
              <img src="https://i.imgur.com/Y5LSoAZ.png" alt="Sales chart" className="img-fluid" />
            </div>
          </div>
        </div>
        <div className="col-lg-5">
          <div className="card border-0 h-100 soft-shadow">
            <div className="card-body">
              <h5 className="card-title">Actividad Reciente</h5>
               <ul className="list-group list-group-flush">
                  <li className="list-group-item d-flex justify-content-between align-items-center border-0 px-0">Venta #5123 por Juan Perez <span>$250.00</span></li>
                  <li className="list-group-item d-flex justify-content-between align-items-center border-0 px-0">Nuevo cliente: "Constructora XYZ"<span></span></li>
                  <li className="list-group-item d-flex justify-content-between align-items-center border-0 px-0">Pago recibido de "Comercial Sur"<span>$1,200.00</span></li>
                  <li className="list-group-item d-flex justify-content-between align-items-center border-0 px-0">Venta #5122 por Ana Gomez<span>$85.50</span></li>
                  <li className="list-group-item d-flex justify-content-between align-items-center border-0 px-0">Nueva entrega programada<span></span></li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;