

import React, { useState, useMemo, useEffect } from 'react';
import type { ClientSheetEntry, CellData, Sale, PendingDelivery, ClientGroup } from '../types';
import { mockRecentSales } from '../services/mockData';
import { formatNumber, parseNumber } from '../services/formatService';
import { createSale, fetchSales, convertSaleResponseToSale } from '../services/saleService';

interface SalesPanelProps {
    clientGroups: ClientGroup[];
    addSheetEntryToClient: (clientId: number, entry: ClientSheetEntry) => void;
    pendingDeliveries: PendingDelivery[];
    setPendingDeliveries: React.Dispatch<React.SetStateAction<PendingDelivery[]>>;
}

const SalesPanel: React.FC<SalesPanelProps> = ({ clientGroups, addSheetEntryToClient, pendingDeliveries, setPendingDeliveries }) => {
    const [selectedGroupId, setSelectedGroupId] = useState('');
    const [selectedClientId, setSelectedClientId] = useState('');
    const [kg, setKg] = useState('');
    const [price, setPrice] = useState('');
    const [paymentAmount, setPaymentAmount] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('Efectivo');
    const [status, setStatus] = useState<{type: 'success' | 'error', message: string} | null>(null);
    const [recentSales, setRecentSales] = useState<Sale[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    
    const [approvingDelivery, setApprovingDelivery] = useState<PendingDelivery | null>(null);
    const [approvalKg, setApprovalKg] = useState('');
    const [approvalPrice, setApprovalPrice] = useState('');

    const subtotal = parseNumber(kg) * parseNumber(price);
    const numPaymentAmount = parseNumber(paymentAmount);
    const change = numPaymentAmount > subtotal ? numPaymentAmount - subtotal : 0;
    const approvalSubtotal = parseNumber(approvalKg) * parseNumber(approvalPrice);
    
    // Cargar ventas desde la API al montar el componente
    useEffect(() => {
        const loadSales = async () => {
            try {
                setIsLoading(true);
                const response = await fetchSales({ limit: 50, sortBy: 'saleDate', sortOrder: 'desc' });
                const sales = response.sales.map(convertSaleResponseToSale);
                setRecentSales(sales);
            } catch (error: any) {
                console.error('Error cargando ventas:', error);
                setStatus({ type: 'error', message: 'Error al cargar las ventas. Usando datos locales.' });
                // Fallback a datos mock si la API falla
                setRecentSales(mockRecentSales);
            } finally {
                setIsLoading(false);
            }
        };

        loadSales();
    }, []);
    
    useEffect(() => {
        if (subtotal > 0) {
            // Automatically populate payment amount with subtotal for convenience
            setPaymentAmount(formatNumber(subtotal));
        } else {
            setPaymentAmount('');
        }
    }, [subtotal]);

    const clientsInSelectedGroup = useMemo(() => {
        if (!selectedGroupId) return [];
        const group = clientGroups.find(g => g.id === selectedGroupId);
        return group ? group.clients : [];
    }, [selectedGroupId, clientGroups]);

    const findClient = (clientId: number) => {
        for (const group of clientGroups) {
            const client = group.clients.find(c => c.id === clientId);
            if (client) return client;
        }
        return null;
    }

    const resetForm = () => {
        setSelectedGroupId('');
        setSelectedClientId('');
        setKg('');
        setPrice('');
        setPaymentMethod('Efectivo');
        setPaymentAmount('');
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setStatus(null);

        if (!selectedClientId) {
            setStatus({ type: 'error', message: 'Por favor, seleccione un cliente.' });
            return;
        }
        const client = findClient(parseInt(selectedClientId, 10));
        if (!client) {
            setStatus({ type: 'error', message: 'Error: Cliente no encontrado.' });
            return;
        }

        const numKg = parseNumber(kg);
        const numPrice = parseNumber(price);
        const numPayment = parseNumber(paymentAmount);

        if (numKg <= 0 || numPrice <= 0) {
            setStatus({ type: 'error', message: 'KG y Precio deben ser números positivos.'});
            return;
        }
        
        if (numPayment < 0) {
            setStatus({ type: 'error', message: 'El monto pagado no puede ser negativo.' });
            return;
        }

        const findHeader = (possibleNames: string[]): string | undefined => {
            const lowerCaseHeaders = client.sheetHeaders.map(h => h ? h.toLowerCase().trim() : '');
            const foundLower = possibleNames.find(name => lowerCaseHeaders.includes(name));
            if (foundLower === undefined) return undefined;
            const index = lowerCaseHeaders.indexOf(foundLower);
            return client.sheetHeaders[index];
        };

        const fechaHeader = findHeader(['fecha']);
        const detalleHeader = findHeader(['detalle', 'descripción', 'concepto']);
        const kgHeader = findHeader(['kg']);
        const precioHeader = findHeader(['precio']);
        const subtotalHeader = findHeader(['subtotal', 'debe', 'total']);
        const pagosHeader = findHeader(['pagos', 'haber', 'abonos', 'entrega']);

        if (!pagosHeader) {
            setStatus({ type: 'error', message: `La planilla de ${client.name} no tiene una columna de Pagos/Haber. No se puede registrar el pago de una venta directa.` });
            return;
        }

        const newRowValues: { [header: string]: CellData } = {};
        client.sheetHeaders.forEach(h => { newRowValues[h] = null; });

        let detalle = 'Venta Directa';
        if (numPayment >= subtotal && subtotal > 0) {
            detalle = `Venta Directa Pagada (${paymentMethod})`;
        } else if (numPayment > 0) {
            detalle = `Venta Directa (Pago Parcial - ${paymentMethod})`;
        } else {
            detalle = `Venta Directa (A crédito)`;
        }

        if (fechaHeader) newRowValues[fechaHeader] = new Date();
        if (detalleHeader) newRowValues[detalleHeader] = detalle;
        if (kgHeader) newRowValues[kgHeader] = numKg;
        if (precioHeader) newRowValues[precioHeader] = numPrice;
        if (subtotalHeader) newRowValues[subtotalHeader] = subtotal;
        
        newRowValues[pagosHeader] = numPayment;

        const newRow: ClientSheetEntry = { id: `sale-${Date.now()}`, values: newRowValues };
        addSheetEntryToClient(Number(client.id || client._id), newRow);

        // Crear la venta en la base de datos
        try {
            const saleData = {
                clientId: client.id.toString(),
                kg: numKg,
                price: numPrice,
                subtotal,
                paymentAmount: numPayment,
                paymentMethod: paymentMethod as 'Efectivo' | 'Transferencia' | 'Cheque',
                employee: 'Admin User',
                notes: `Venta directa - ${paymentMethod}`
            };

            const newSaleResponse = await createSale(saleData);
            const newSaleRecord = convertSaleResponseToSale(newSaleResponse);
            setRecentSales([newSaleRecord, ...recentSales]);
        } catch (error: any) {
            console.error('Error creando venta en la base de datos:', error);
            // Si falla la API, crear venta local como fallback
            const newSaleRecord: Sale = {
                id: `#${Math.floor(Math.random() * 9000) + 1000}`,
                employee: 'Admin User',
                client: client.name,
                amount: subtotal,
                date: new Date(),
                paymentMethod: paymentMethod as 'Efectivo' | 'Transferencia' | 'Cheque',
            };
            setRecentSales([newSaleRecord, ...recentSales]);
            setStatus({ type: 'error', message: 'Venta registrada localmente. Error al guardar en la base de datos.' });
            return;
        }

        setStatus({ type: 'success', message: `Venta por ${formatNumber(subtotal)} y pago por ${formatNumber(numPayment)} registrados para ${client.name}.` });
        resetForm();
    };

    const handleOpenApprovalModal = (pendingId: string) => {
        const deliveryToApprove = pendingDeliveries.find(p => p.id === pendingId);
        if (deliveryToApprove) {
            setApprovingDelivery(deliveryToApprove);
            setApprovalKg('');
            setApprovalPrice('');
        }
    };
    
    const handleConfirmApproval = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!approvingDelivery) return;

        const client = findClient(approvingDelivery.clientId);
        if (!client) {
            setStatus({ type: 'error', message: `Cliente con ID ${approvingDelivery.clientId} no encontrado.` });
            setApprovingDelivery(null);
            return;
        }

        const numKg = parseNumber(approvalKg);
        const numPrice = parseNumber(approvalPrice);

        if (numKg < 0 || numPrice < 0) {
            setStatus({ type: 'error', message: 'KG y Precio deben ser números válidos (0 o más).' });
            return;
        }

        const findHeader = (possibleNames: string[]): string | undefined => {
            const lowerCaseHeaders = client.sheetHeaders.map(h => h ? h.toLowerCase().trim() : '');
            const foundLower = possibleNames.find(name => lowerCaseHeaders.includes(name));
            if (foundLower === undefined) return undefined;
            const index = lowerCaseHeaders.indexOf(foundLower);
            return client.sheetHeaders[index];
        };

        const fechaHeader = findHeader(['fecha']);
        const detalleHeader = findHeader(['detalle', 'descripción', 'concepto']);
        const kgHeader = findHeader(['kg']);
        const precioHeader = findHeader(['precio']);
        const subtotalHeader = findHeader(['subtotal', 'debe', 'total']);
        const pagosHeader = findHeader(['pagos', 'haber', 'abonos', 'entrega']);

        if (!pagosHeader) {
            setStatus({ type: 'error', message: `La planilla de ${client.name} no tiene una columna de Pagos/Haber.` });
            setApprovingDelivery(null);
            return;
        }

        const newRowValues: { [header: string]: CellData } = {};
        client.sheetHeaders.forEach(h => { newRowValues[h] = null; });

        if (fechaHeader) newRowValues[fechaHeader] = new Date();
        if (detalleHeader) newRowValues[detalleHeader] = `Pago/Venta Reparto Aprobado - ${approvingDelivery.paymentMethod}`;
        if (kgHeader) newRowValues[kgHeader] = numKg > 0 ? numKg : null;
        if (precioHeader) newRowValues[precioHeader] = numPrice > 0 ? numPrice : null;
        if (subtotalHeader) newRowValues[subtotalHeader] = approvalSubtotal > 0 ? approvalSubtotal : null;
        newRowValues[pagosHeader] = approvingDelivery.amount;

        const newRow: ClientSheetEntry = { id: `approved-${Date.now()}`, values: newRowValues };
        addSheetEntryToClient(Number(client.id || client._id), newRow);
        
        setPendingDeliveries(prev => prev.filter(p => p.id !== approvingDelivery.id));

        // Crear la venta en la base de datos
        try {
            const saleData = {
                clientId: client.id.toString(),
                kg: numKg > 0 ? numKg : 0,
                price: numPrice > 0 ? numPrice : 0,
                subtotal: approvalSubtotal > 0 ? approvalSubtotal : 0,
                paymentAmount: approvingDelivery.amount,
                paymentMethod: approvingDelivery.paymentMethod,
                employee: 'Repartidor',
                notes: `Pago/Venta Reparto Aprobado - ${approvingDelivery.paymentMethod}`
            };

            const newSaleResponse = await createSale(saleData);
            const newSaleRecord = convertSaleResponseToSale(newSaleResponse);
            setRecentSales(prev => [newSaleRecord, ...prev]);
        } catch (error: any) {
            console.error('Error creando venta de reparto en la base de datos:', error);
            // Si falla la API, crear venta local como fallback
            const newSaleRecord: Sale = {
                id: `APR-${approvingDelivery.id.slice(-4)}`,
                employee: 'Repartidor',
                client: client.name,
                amount: approvingDelivery.amount,
                date: new Date(),
                paymentMethod: approvingDelivery.paymentMethod,
            };
            setRecentSales(prev => [newSaleRecord, ...prev]);
            setStatus({ type: 'error', message: 'Venta registrada localmente. Error al guardar en la base de datos.' });
            return;
        }

        setStatus({ type: 'success', message: `Pago de ${client.name} aprobado y registrado.` });
        setApprovingDelivery(null);
    };


    const handleReject = (pendingId: string) => {
        setPendingDeliveries(prev => prev.filter(p => p.id !== pendingId));
        setStatus({ type: 'success', message: 'Entrega rechazada.' });
    };
    
  return (
    <div>
        <h1 className="h2 mb-4">Panel de Ventas</h1>
        {status && <div className={`alert alert-${status.type} alert-dismissible fade show`}>{status.message}<button type="button" className="btn-close" onClick={() => setStatus(null)}></button></div>}
        <div className="row g-4">
            <div className="col-lg-5">
                 <div className="card border-0 soft-shadow h-100">
                    <div className="card-header bg-white border-0 pt-3">
                        <h5 className="card-title"><i className="fa-solid fa-cart-plus me-2"></i>Nueva Venta Directa</h5>
                    </div>
                    <div className="card-body">
                        <form onSubmit={handleSubmit}>
                            <div className="mb-3">
                                <label htmlFor="groupSelect" className="form-label">Carpeta de Clientes</label>
                                <select id="groupSelect" className="form-select" value={selectedGroupId} onChange={e => { setSelectedGroupId(e.target.value); setSelectedClientId(''); }}>
                                    <option value="">Seleccionar carpeta...</option>
                                    {clientGroups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                                </select>
                            </div>
                            <div className="mb-3">
                                <label htmlFor="clientSelect" className="form-label">Cliente</label>
                                <select id="clientSelect" className="form-select" value={selectedClientId} onChange={e => setSelectedClientId(e.target.value)} required disabled={!selectedGroupId}>
                                    <option value="">Seleccionar cliente...</option>
                                    {clientsInSelectedGroup.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                            </div>
                            <div className="row">
                                <div className="col-md-6 mb-3">
                                    <label htmlFor="kgInput" className="form-label">KG</label>
                                    <input type="text" id="kgInput" className="form-control" value={kg} onChange={e => setKg(e.target.value)} placeholder="0,00" required/>
                                </div>
                                <div className="col-md-6 mb-3">
                                    <label htmlFor="priceInput" className="form-label">Precio</label>
                                    <input type="text" id="priceInput" className="form-control" value={price} onChange={e => setPrice(e.target.value)} placeholder="0,00" required/>
                                </div>
                            </div>
                             <div className="mb-3">
                                <label htmlFor="paymentMethodSelect" className="form-label">Método de Pago</label>
                                <select id="paymentMethodSelect" className="form-select" value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)}>
                                  <option>Efectivo</option>
                                  <option>Transferencia</option>
                                  <option>Cheque</option>
                                </select>
                            </div>
                            <div className="mb-3">
                                <label htmlFor="paymentAmountInput" className="form-label">Entrega Cliente</label>
                                <input 
                                    type="text" 
                                    id="paymentAmountInput" 
                                    className="form-control" 
                                    value={paymentAmount} 
                                    onChange={e => setPaymentAmount(e.target.value)} 
                                    placeholder="0,00"
                                />
                            </div>
                             <div className="alert alert-info">
                                <div className="d-flex justify-content-between">
                                    <span>Subtotal:</span>
                                    <span className="fs-5 fw-bold">${formatNumber(subtotal)}</span>
                                </div>
                                <div className="d-flex justify-content-between mt-1">
                                    <span>Paga con:</span>
                                    <span className="fs-5 fw-bold">${formatNumber(numPaymentAmount)}</span>
                                </div>
                                {change > 0 && (
                                    <>
                                        <hr className="my-1"/>
                                        <div className="d-flex justify-content-between text-success">
                                            <strong >Sobrante:</strong>
                                            <strong className="fs-5">${formatNumber(change)}</strong>
                                        </div>
                                    </>
                                )}
                            </div>
                            <div className="d-grid">
                                <button type="submit" className="btn btn-primary" disabled={subtotal <= 0}>
                                  <i className="fa-solid fa-plus me-2"></i>Registrar Venta
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
            <div className="col-lg-7">
                <div className="card border-0 soft-shadow h-100">
                    <div className="card-header bg-white border-0 pt-3">
                        <h5 className="card-title"><i className="fa-solid fa-clock-rotate-left me-2"></i>Ventas Recientes</h5>
                    </div>
                    <div className="card-body">
                        {isLoading && (
                            <div className="text-center py-3">
                                <div className="spinner-border text-primary" role="status">
                                    <span className="visually-hidden">Cargando...</span>
                                </div>
                                <p className="mt-2 text-muted">Cargando ventas...</p>
                            </div>
                        )}
                        {!isLoading && (
                         <div className="table-responsive">
                            <table className="table table-striped">
                                <thead>
                                    <tr>
                                        <th>ID</th>
                                        <th>Cliente</th>
                                        <th>Monto</th>
                                        <th>Fecha</th>
                                        <th>Método</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recentSales.map(sale => (
                                        <tr key={sale.id}>
                                            <td>{sale.id}</td>
                                            <td>{sale.client}</td>
                                            <td>${formatNumber(sale.amount)}</td>
                                            <td>{sale.date.toLocaleDateString()}</td>
                                            <td>{sale.paymentMethod}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
        {pendingDeliveries.length > 0 && (
            <div className="card border-0 soft-shadow mt-4">
                <div className="card-header bg-warning-subtle border-0 pt-3">
                    <h5 className="card-title text-dark"><i className="fa-solid fa-hourglass-half me-2"></i>Entregas Pendientes de Aprobación</h5>
                </div>
                <div className="card-body">
                    <div className="table-responsive">
                        <table className="table table-hover align-middle">
                            <thead>
                                <tr>
                                    <th>Cliente</th>
                                    <th>Monto Pagado</th>
                                    <th>Método</th>
                                    <th>Fecha de Envío</th>
                                    <th>Remito</th>
                                    <th>Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {pendingDeliveries.map(pending => (
                                    <tr key={pending.id}>
                                        <td>{pending.clientName}</td>
                                        <td>${formatNumber(pending.amount)}</td>
                                        <td>{pending.paymentMethod}</td>
                                        <td>{pending.submissionDate.toLocaleString()}</td>
                                        <td>
                                            {pending.imagePreview ? 
                                                <a href={pending.imagePreview} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-outline-info">
                                                    <i className="fa-solid fa-image"></i> Ver
                                                </a> : 'N/A'}
                                        </td>
                                        <td>
                                            <button className="btn btn-sm btn-success me-2" onClick={() => handleOpenApprovalModal(pending.id)} title="Aprobar y Completar" data-bs-toggle="modal" data-bs-target="#approvalModal">
                                                <i className="fa-solid fa-check"></i>
                                            </button>
                                            <button className="btn btn-sm btn-danger" onClick={() => handleReject(pending.id)} title="Rechazar">
                                                <i className="fa-solid fa-times"></i>
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        )}
        
        {/* Approval Modal */}
        <div className="modal fade" id="approvalModal" tabIndex={-1} aria-labelledby="approvalModalLabel" aria-hidden="true">
            <div className="modal-dialog modal-dialog-centered">
                <div className="modal-content">
                    <form onSubmit={handleConfirmApproval}>
                        <div className="modal-header">
                            <h5 className="modal-title" id="approvalModalLabel">Completar y Aprobar Entrega</h5>
                            <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Close" onClick={() => setApprovingDelivery(null)}></button>
                        </div>
                        <div className="modal-body">
                            {approvingDelivery && (
                                <>
                                    <p><strong>Cliente:</strong> {approvingDelivery.clientName}</p>
                                    <p><strong>Monto Pagado:</strong> ${formatNumber(approvingDelivery.amount)} ({approvingDelivery.paymentMethod})</p>
                                    <hr />
                                    <p className="text-muted">Complete la información de la venta para registrarla correctamente en la planilla.</p>
                                    <div className="row">
                                        <div className="col-md-6 mb-3">
                                            <label htmlFor="approvalKgInput" className="form-label">KG</label>
                                            <input type="text" id="approvalKgInput" className="form-control" value={approvalKg} onChange={e => setApprovalKg(e.target.value)} placeholder="0,00" required/>
                                        </div>
                                        <div className="col-md-6 mb-3">
                                            <label htmlFor="approvalPriceInput" className="form-label">Precio</label>
                                            <input type="text" id="approvalPriceInput" className="form-control" value={approvalPrice} onChange={e => setApprovalPrice(e.target.value)} placeholder="0,00" required/>
                                        </div>
                                    </div>
                                    <div className="alert alert-secondary">
                                        <strong>Subtotal Venta (Debe):</strong>
                                        <strong className="fs-5 float-end">${formatNumber(approvalSubtotal)}</strong>
                                    </div>
                                </>
                            )}
                        </div>
                        <div className="modal-footer">
                            <button type="button" className="btn btn-secondary" data-bs-dismiss="modal" onClick={() => setApprovingDelivery(null)}>Cancelar</button>
                            <button type="submit" className="btn btn-primary" data-bs-dismiss="modal" onClick={handleConfirmApproval} disabled={!approvingDelivery}>
                                <i className="fa-solid fa-check-double me-2"></i>Confirmar Aprobación
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    </div>
  );
};

export default SalesPanel;