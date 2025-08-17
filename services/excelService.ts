
import type { Client, ClientSheetEntry, CellData } from '../types';

// The XLSX variable is globally available from the CDN script in index.html
declare var XLSX: any;

/**
 * Safely parses a value into a float, returning null for empty or non-numeric values,
 * but correctly handling the number 0.
 * @param value The value to parse.
 * @returns A number or null.
 */
const safeParseFloat = (value: any): number | null => {
    if (value === null || value === undefined || value === '') return null;
    if (typeof value === 'number') return value;
    const strValue = String(value).trim();
    if (strValue === '') return null;
    const num = parseFloat(strValue.replace(',', '.')); // Replace comma for decimal
    return isNaN(num) ? null : num;
};


/**
 * Parses a multi-sheet .xlsx file into an array of Client objects.
 * Each sheet is treated as a separate client. All rows and columns are imported.
 * @param file The Excel file to parse.
 * @returns A promise that resolves with an array of Client objects.
 */
export const parseAndTransformExcel = (file: File): Promise<Client[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = event.target?.result;
        const workbook = XLSX.read(data, { type: 'array', cellDates: true });
        
        const clients: Client[] = [];
        let client_id_counter = Date.now();

        for (const sheetName of workbook.SheetNames) {
          const worksheet = workbook.Sheets[sheetName];
          const json: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: null });

          if (json.length < 1) continue; // Skip empty sheets. Header is optional.

          const originalHeaders: string[] = json.length > 0 ? json[0].map(h => String(h || '').trim()) : [];
          if (originalHeaders.length === 0 || originalHeaders.every(h => h === '')) continue; // Skip sheets with no headers.

          const sheetData = json.slice(1).map((row, index): ClientSheetEntry | null => {
            const values: { [header: string]: CellData } = {};
            let isRowEmpty = true;

            originalHeaders.forEach((header, i) => {
                const cellValue = row[i];
                 if (cellValue !== null && String(cellValue).trim() !== '') {
                    isRowEmpty = false;
                }

                // XLSX with `cellDates: true` parses dates into JS Date objects.
                // We check for that first, then attempt to parse numbers.
                if (cellValue instanceof Date) {
                    values[header] = cellValue;
                } else {
                    const num = safeParseFloat(cellValue);
                    // Use parsed number if valid, otherwise keep original value (could be string, boolean, null)
                    values[header] = num !== null ? num : cellValue;
                }
            });

            // Do not import rows that are completely empty
            if (isRowEmpty) {
                return null;
            }

            return {
              id: `row-${Date.now()}-${index}`,
              values,
            };
          }).filter((entry): entry is ClientSheetEntry => entry !== null);

          if (sheetData.length > 0) {
              clients.push({
                id: client_id_counter++,
                name: sheetName,
                contact: 'Importado de Excel',
                email: 'N/A',
                sheetHeaders: originalHeaders,
                sheet: sheetData,
              });
          }
        }
        resolve(clients);
      } catch (error) {
        console.error("Error parsing Excel file:", error);
        reject(error);
      }
    };
    reader.onerror = (error) => reject(error);
    reader.readAsArrayBuffer(file);
  });
};

/**
 * Exports an array of clients to a single .xlsx file, with each client on a separate sheet.
 * @param clients The array of Client objects.
 * @param fileName The name for the downloaded file.
 */
export const exportClientsToExcel = (clients: Client[], fileName: string): void => {
    const workbook = XLSX.utils.book_new();
    clients.forEach(client => {
        const worksheet = createSheetFromData(client.sheet, client.sheetHeaders);
        XLSX.utils.book_append_sheet(workbook, worksheet, client.name);
    });
    XLSX.writeFile(workbook, ensureExtension(fileName));
};

/**
 * Exports a single client's sheet data to an .xlsx file.
 * @param sheetData The sheet data to export.
 * @param headers The original headers for the sheet.
 * @param sheetName The name for the sheet inside the Excel file.
 * @param fileName The name for the downloaded file.
 */
export const exportSheetToExcel = (sheetData: ClientSheetEntry[], headers: string[], sheetName: string, fileName:string) => {
    const workbook = XLSX.utils.book_new();
    const worksheet = createSheetFromData(sheetData, headers);
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
    XLSX.writeFile(workbook, ensureExtension(fileName));
}

// --- Helpers ---

const ensureExtension = (fileName: string) => fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`;

const createSheetFromData = (sheetData: ClientSheetEntry[], headers: string[]) => {
    const body = sheetData.map(row => {
        return headers.map(header => {
            return row.values[header];
        });
    });

    const dataToExport = [headers, ...body];
    const worksheet = XLSX.utils.aoa_to_sheet(dataToExport);

    // Style dates as dates if a 'fecha' column exists
    const fechaIndex = headers.findIndex(h => h.toLowerCase() === 'fecha');
    if (fechaIndex !== -1) {
        worksheet['!cols'] = worksheet['!cols'] || [];
        worksheet['!cols'][fechaIndex] = { wch: 12 }; // Set date column width
        body.forEach((_row, index) => {
            const cellRef = XLSX.utils.encode_cell({c: fechaIndex, r: index + 1});
            if (worksheet[cellRef] && worksheet[cellRef].v instanceof Date) {
                worksheet[cellRef].t = 'd';
                worksheet[cellRef].z = 'dd-mm-yyyy';
            }
        });
    }
    return worksheet;
}
