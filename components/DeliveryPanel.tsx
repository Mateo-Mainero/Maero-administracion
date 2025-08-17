

import React, { useState, useMemo } from 'react';
import type { ClientGroup, PendingDelivery } from '../types';
import { parseNumber } from '../services/formatService';


interface DeliveryPanelProps {
    clientGroups: ClientGroup[];
    setPendingDeliveries: React.Dispatch<React.SetStateAction<PendingDelivery[]>>;
}

const DeliveryPanel: React.FC<DeliveryPanelProps> = ({ clientGroups, setPendingDeliveries }) => {
    const [selectedGroupId, setSelectedGroupId] = useState('');
    const [selectedClientId, setSelectedClientId] = useState('');
    const [amount, setAmount] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('Efectivo');
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [status, setStatus] = useState<{type: 'success' | 'error', message: string} | null>(null);

    const clientsInSelectedGroup = useMemo(() => {
        if (!selectedGroupId) return [];
        const group = clientGroups.find(g => g.id === selectedGroupId);
        return group ? group.clients : [];
    }, [selectedGroupId, clientGroups]);

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if(e.target.files && e.target.files[0]) {
            const reader = new FileReader();
            reader.onloadend = () => {
                 setImagePreview(reader.result as string);
            }
            reader.readAsDataURL(e.target.files[0]);
        } else {
            setImagePreview(null);
        }
    }
    
    const resetForm = () => {
        setSelectedGroupId('');
        setSelectedClientId('');
        setAmount('');
        setPaymentMethod('Efectivo');
        setImagePreview(null);
        const fileInput = document.getElementById('imageUpload') as HTMLInputElement;
        if(fileInput) fileInput.value = '';
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setStatus(null);

        if (!selectedClientId) {
            setStatus({ type: 'error', message: 'Por favor, seleccione un cliente.' });
            return;
        }

        const client = clientsInSelectedGroup.find(c => c.id === parseInt(selectedClientId));
        if (!client) {
            setStatus({ type: 'error', message: 'Error: Cliente no encontrado.' });
            return;
        }

        const numAmount = parseNumber(amount);
        if (numAmount <= 0) {
            setStatus({ type: 'error', message: 'El monto debe ser un número positivo.'});
            return;
        }
        
        const newPendingDelivery: PendingDelivery = {
            id: `pending-${Date.now()}`,
            clientId: Number(client.id || client._id),
            clientName: client.name,
            amount: numAmount,
            paymentMethod: paymentMethod as 'Efectivo' | 'Transferencia' | 'Cheque',
            submissionDate: new Date(),
            imagePreview: imagePreview || undefined
        };
        
        setPendingDeliveries(prev => [newPendingDelivery, ...prev]);

        setStatus({ type: 'success', message: `Pago de $${numAmount.toFixed(2)} para ${client.name} ha sido enviado para su aprobación.` });
        resetForm();
    };
    
    const paymentMethods = [
      { name: 'Efectivo', icon: 'fa-solid fa-money-bill-wave' },
      { name: 'Transferencia', icon: 'fa-solid fa-right-left' },
      { name: 'Cheque', icon: 'fa-solid fa-money-check-dollar' },
    ];

  return (
    <div>
        <h1 className="h2 mb-4">Panel de Reparto</h1>
        <div className="row justify-content-center">
            <div className="col-lg-8 col-xl-7">
                <div className="card border-0 soft-shadow">
                    <div className="card-header bg-white border-0 pt-3">
                        <h5 className="card-title">Registrar Pago de Cliente</h5>
                    </div>
                    <div className="card-body p-4">
                        {status && <div className={`alert alert-${status.type}`}>{status.message}</div>}
                        <form onSubmit={handleSubmit}>
                            <div className="mb-4">
                                <label htmlFor="groupSelect" className="form-label fs-5">1. Seleccione la Carpeta</label>
                                <select id="groupSelect" className="form-select form-select-lg" value={selectedGroupId} onChange={e => {setSelectedGroupId(e.target.value); setSelectedClientId('')}}>
                                    <option value="">Seleccionar carpeta...</option>
                                    {clientGroups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                                </select>
                            </div>

                            <div className="mb-4">
                                <label htmlFor="clientSelect" className="form-label fs-5">2. Seleccione el Cliente</label>
                                <select id="clientSelect" className="form-select form-select-lg" value={selectedClientId} onChange={e => setSelectedClientId(e.target.value)} disabled={!selectedGroupId}>
                                    <option value="">Seleccionar cliente...</option>
                                    {clientsInSelectedGroup.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                            </div>

                             <div className="mb-4">
                                <label htmlFor="paymentAmount" className="form-label fs-5">3. Ingrese el Monto</label>
                                <div className="input-group input-group-lg">
                                    <span className="input-group-text">$</span>
                                    <input type="text" id="paymentAmount" className="form-control" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0,00" />
                                </div>
                            </div>
                            
                            <div className="mb-4">
                                <label className="form-label fs-5 d-block">4. Elija el Método de Pago</label>
                                <div className="d-flex justify-content-center gap-3">
                                  {paymentMethods.map(method => (
                                      <button 
                                        type="button" 
                                        key={method.name} 
                                        className={`btn btn-lg flex-fill ${paymentMethod === method.name ? 'btn-primary' : 'btn-outline-primary'}`}
                                        onClick={() => setPaymentMethod(method.name)}
                                      >
                                        <i className={`${method.icon} me-2`}></i>{method.name}
                                      </button>
                                  ))}
                                </div>
                            </div>

                             <div className="mb-4">
                                <label htmlFor="imageUpload" className="form-label fs-5">5. Adjuntar Remito (Opcional)</label>
                                <input id="imageUpload" type="file" className="form-control form-control-lg" accept="image/*,application/pdf" onChange={handleImageChange}/>
                                {imagePreview && <div className="mt-3 text-center"><img src={imagePreview} alt="Preview" className="img-thumbnail" style={{maxHeight: '200px'}} /></div>}
                            </div>

                            <hr className="my-4" />
                            <div className="d-grid gap-2">
                                <button type="submit" className="btn btn-success btn-lg" disabled={!selectedClientId || !amount || parseNumber(amount) <= 0}>
                                  <i className="fa-solid fa-paper-plane me-2"></i>Enviar para Aprobación
                                </button>
                                <button type="button" className="btn btn-outline-secondary" onClick={resetForm}>Cancelar</button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    </div>
  );
};

export default DeliveryPanel;