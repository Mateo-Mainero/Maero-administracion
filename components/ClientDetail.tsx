
import React, { useState, useMemo } from 'react';
import type { Client, ClientSheetEntry, CellData } from '../types';
import { exportSheetToExcel } from '../services/excelService';
import { formatNumber, parseNumber } from '../services/formatService';
import YearSelector from './YearSelector';

// Helper to format dates for input[type=date]
const formatDateForInput = (date: Date | CellData): string => {
    if (!(date instanceof Date) || isNaN(date.getTime())) return '';
    // Adjust for timezone offset to prevent the date from showing as the previous day
    const d = new Date(date);
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().split('T')[0];
};

const getValueAsNumber = (value: any): number => {
    if (typeof value === 'number') return value;
    if (value === null || value === undefined || value === '') return 0;
    // This is for values from the data model, not user-formatted input.
    const num = parseFloat(String(value).replace(',', '.'));
    return isNaN(num) ? 0 : num;
};

// Common column name variations.
const DEBIT_COL_NAMES = ['subtotal', 'debe', 'total'];
const CREDIT_COL_NAMES = ['pagos', 'haber', 'abonos', 'entrega'];
const SALDO_COL_NAMES = ['saldo', 'balance'];
const FECHA_COL_NAME = 'fecha';

interface ClientDetailProps {
  client: Client;
  setClient: (client: Client) => void;
  onBack: () => void;
}

const ClientDetail: React.FC<ClientDetailProps> = ({ client, setClient, onBack }) => {
  const [selectedYear, setSelectedYear] = useState<number | null>(null);

  // Memoized hook to find key column headers once
  const columnHeaders = useMemo(() => {
    const lowerCaseHeaders = client.sheetHeaders.map(h => h.toLowerCase().trim());
    const getOriginalHeader = (names: string[]) => {
      const foundLower = names.find(name => lowerCaseHeaders.includes(name));
      if (!foundLower) return undefined;
      const index = lowerCaseHeaders.indexOf(foundLower);
      return client.sheetHeaders[index];
    };
    const getOriginalHeaderByName = (name: string) => {
        const index = lowerCaseHeaders.indexOf(name);
        return index !== -1 ? client.sheetHeaders[index] : undefined;
    }

    return {
      fechaHeader: getOriginalHeaderByName(FECHA_COL_NAME),
      debitColHeader: getOriginalHeader(DEBIT_COL_NAMES),
      creditColHeader: getOriginalHeader(CREDIT_COL_NAMES),
      saldoHeader: getOriginalHeader(SALDO_COL_NAMES),
      precioColHeader: getOriginalHeaderByName('precio'),
      kgColHeader: getOriginalHeaderByName('kg'),
    };
  }, [client.sheetHeaders]);
  
  const availableYears = useMemo(() => {
    const { fechaHeader } = columnHeaders;
    if (!fechaHeader) return [];

    const years = new Set(
        client.sheet.map(entry => {
            const dateVal = entry.values[fechaHeader];
            if (dateVal instanceof Date && !isNaN(dateVal.getTime())) {
                return dateVal.getFullYear();
            }
            return null;
        })
        .filter((year): year is number => year !== null && year > 1900)
    );
    return Array.from(years).sort((a, b) => b - a);
  }, [client.sheet, columnHeaders]);
  
  const { processedSheet, startingBalance, totals } = useMemo(() => {
    const { fechaHeader, debitColHeader, creditColHeader, saldoHeader, precioColHeader, kgColHeader } = columnHeaders;

    // 1. First pass: Process the entire sheet to calculate a definitive running balance for every row.
    let runningBalance = 0;
    const masterSheetData = client.sheet.map(entry => {
        const precio = precioColHeader ? getValueAsNumber(entry.values[precioColHeader]) : 0;
        const kg = kgColHeader ? getValueAsNumber(entry.values[kgColHeader]) : 0;
        const debit = debitColHeader ? getValueAsNumber(entry.values[debitColHeader]) : (precio * kg);
        const credit = creditColHeader ? getValueAsNumber(entry.values[creditColHeader]) : 0;

        runningBalance += (debit - credit);
        
        const newValues = { ...entry.values };
        if(saldoHeader) {
            newValues[saldoHeader] = runningBalance;
        }

        return { ...entry, values: newValues, subtotal: debit };
    });

    const getBalanceFromRow = (row: typeof masterSheetData[0]): number => {
        if (saldoHeader && row.values[saldoHeader] !== undefined) {
             return getValueAsNumber(row.values[saldoHeader]);
        }
        // Fallback to subtotal logic if no saldo column
        const credit = creditColHeader ? getValueAsNumber(row.values[creditColHeader]) : 0;
        return (row.subtotal || 0) - credit;
    };

    const overallFinalBalance = masterSheetData.length > 0 ? getBalanceFromRow(masterSheetData[masterSheetData.length - 1]) : 0;
    
    // 2. Second pass: Filter by year and calculate view-specific totals.
    let startBalance = 0;
    let sheetForDisplay = masterSheetData;

    if (selectedYear && fechaHeader) {
      const priorSheet = masterSheetData.filter(entry => {
        const date = entry.values[fechaHeader];
        return date instanceof Date && !isNaN(date.getTime()) && date.getFullYear() < selectedYear;
      });

      sheetForDisplay = masterSheetData.filter(entry => {
        const date = entry.values[fechaHeader];
        if (!(date instanceof Date) || isNaN(date.getTime())) {
          return true;
        }
        return date.getFullYear() >= selectedYear;
      });

      if (priorSheet.length > 0) {
        startBalance = getBalanceFromRow(priorSheet[priorSheet.length - 1]);
      }
    }
    
    // 3. Calculate totals for the visible sheet
    const totalDebits = sheetForDisplay.reduce((acc, row) => acc + (row.subtotal || 0), 0);
    const totalCredits = sheetForDisplay.reduce((acc, row) => {
        const credit = creditColHeader ? getValueAsNumber(row.values[creditColHeader]) : 0;
        return acc + credit;
    }, 0);

    return { 
        processedSheet: sheetForDisplay, 
        startingBalance: startBalance,
        totals: { totalDebits, totalCredits, overallFinalBalance },
    };
  }, [client.sheet, client.sheetHeaders, selectedYear, columnHeaders]);
  

  const handleCellChange = (id: string, header: string, value: string) => {
    const newSheet = client.sheet.map(row => {
      if (row.id === id) {
          const newValues = { ...row.values };
          if (header === columnHeaders.fechaHeader) {
              const date = new Date(value);
              const tzOffset = date.getTimezoneOffset() * 60000;
              newValues[header] = value ? new Date(date.getTime() + tzOffset) : null;
          } else {
              const originalValue = row.values[header];
              // If original was a number, or it's a new empty cell, treat it as numeric.
              if(typeof originalValue === 'number' || originalValue === null) {
                newValues[header] = parseNumber(value);
              } else {
                newValues[header] = value;
              }
          }
          return { ...row, values: newValues };
      }
      return row;
    });
    setClient({ ...client, sheet: newSheet });
  };
  
  const addRow = () => {
    const newRowValues: { [header: string]: CellData } = {};
    client.sheetHeaders.forEach(h => newRowValues[h] = null);
    
    if (columnHeaders.fechaHeader) {
        newRowValues[columnHeaders.fechaHeader] = new Date();
    }

    const newRow: ClientSheetEntry = {
        id: `new-${Date.now()}`,
        values: newRowValues
    };
    setClient({ ...client, sheet: [...client.sheet, newRow]});
  }
  
  const deleteRow = (id: string) => {
    if (window.confirm('¿Está seguro de que desea eliminar esta fila?')) {
      const newSheet = client.sheet.filter(row => row.id !== id);
      setClient({ ...client, sheet: newSheet });
    }
  }

  const handleExport = () => {
    // Pass the processed sheet data with corrected balances to the export function.
    exportSheetToExcel(processedSheet, client.sheetHeaders, client.name, `${client.name}_${selectedYear || 'completo'}.xlsx`);
  }
  
  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
        <div>
            <button className="btn btn-light me-3" onClick={onBack} title="Volver a Clientes"><i className="fa-solid fa-arrow-left"></i></button>
            <h1 className="h2 d-inline-block align-middle mb-0">Planilla: {client.name}</h1>
        </div>
        <div className="d-flex align-items-center gap-2">
            {availableYears.length > 0 && <YearSelector years={availableYears} selectedYear={selectedYear} onYearChange={setSelectedYear} />}
            <button className="btn btn-primary" onClick={addRow}><i className="fa-solid fa-plus me-2"></i>Agregar Fila</button>
            <button className="btn btn-success" onClick={handleExport}><i className="fa-solid fa-file-excel me-2"></i>Exportar Vista</button>
        </div>
      </div>

      <div className="card border-0 soft-shadow">
        <div className="card-body">
            <div className="table-responsive" style={{maxHeight: '70vh'}}>
            <table className="table table-bordered table-hover align-middle">
            <thead className="table-light text-center" style={{position: 'sticky', top: 0, zIndex: 1}}>
                <tr>
                    {client.sheetHeaders.map(header => <th key={header}>{header}</th>)}
                    <th>Acciones</th>
                </tr>
            </thead>
            <tbody>
                {selectedYear && columnHeaders.saldoHeader && (
                    <tr className="table-info">
                        <td colSpan={client.sheetHeaders.indexOf(columnHeaders.saldoHeader)} className="text-end fw-bold">Saldo Anterior (hasta {selectedYear - 1})</td>
                        <td className="text-end pe-3 fw-bold">{`$${formatNumber(startingBalance)}`}</td>
                        <td colSpan={client.sheetHeaders.length - client.sheetHeaders.indexOf(columnHeaders.saldoHeader)}></td>
                    </tr>
                )}
                {processedSheet.map((row) => (
                    <tr key={row.id}>
                        {client.sheetHeaders.map(header => {
                            const value = row.values[header];
                            const isDateCol = header === columnHeaders.fechaHeader;
                            const isSaldoCol = header === columnHeaders.saldoHeader;
                            const isNumeric = typeof value === 'number';
                            
                            return (<td key={header} className={`${isNumeric ? 'text-end' : ''} ${isSaldoCol ? 'fw-bold bg-light-subtle' : ''}`}>
                                {isDateCol ? (
                                    <input type="date" className="form-control border-0 bg-transparent p-1" value={formatDateForInput(value)} onChange={e => handleCellChange(row.id, header, e.target.value)} />
                                ) : (
                                    <input type="text" className={`form-control border-0 bg-transparent p-1 ${isNumeric ? 'text-end' : ''}`} value={isNumeric ? formatNumber(value) : String(value ?? '')} onChange={e => handleCellChange(row.id, header, e.target.value)} placeholder="..." readOnly={isSaldoCol} />
                                )}
                            </td>)
                        })}
                        <td className="text-center">
                            <button className="btn btn-sm btn-outline-danger" onClick={() => deleteRow(row.id)} title="Eliminar fila">
                                <i className="fa-solid fa-trash-can"></i>
                            </button>
                        </td>
                    </tr>
                ))}
            </tbody>
            <tfoot className="fw-bold bg-light">
                 <tr>
                    <td colSpan={Math.max(1, client.sheetHeaders.length - 2)} className="text-end border-0">Totales (Vista Actual):</td>
                    <td className="text-end text-success border-0">{`$${formatNumber(totals.totalDebits)}`}</td>
                    <td className="text-end text-danger border-0">{`$${formatNumber(totals.totalCredits)}`}</td>
                    <td className="border-0"></td>
                </tr>
                <tr className="fs-5">
                    <td colSpan={client.sheetHeaders.length -1} className="text-end border-0 pt-3">
                       Saldo Final (General):
                    </td>
                    <td className="text-end border-0 pt-3 fw-bolder text-primary">{`$${formatNumber(totals.overallFinalBalance)}`}</td>
                    <td className="border-0"></td>
                </tr>
            </tfoot>
            </table>
            </div>
        </div>
      </div>
    </div>
  );
};

export default ClientDetail;