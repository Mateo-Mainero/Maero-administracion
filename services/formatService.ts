/**
 * Formats a number into a string with a dot for thousands separator and a comma for the decimal separator.
 * e.g., 1234.56 -> "1.234,56"
 * @param num The number to format.
 * @returns A formatted string, or an empty string for invalid input.
 */
export const formatNumber = (num: number | null | undefined): string => {
  if (num === null || num === undefined || isNaN(num)) return '';
  // Ensure we have 2 decimal places.
  const fixedNum = num.toFixed(2);
  // Split into integer and decimal parts.
  const [integerPart, decimalPart] = fixedNum.split('.');
  // Add thousand separators to the integer part.
  const formattedIntegerPart = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  // Combine with a comma.
  return `${formattedIntegerPart},${decimalPart}`;
};

/**
 * Parses a formatted string (e.g., "1.234,56" or "1234.56") into a number.
 * @param str The string to parse.
 * @returns A number, or 0 if parsing fails.
 */
export const parseNumber = (str: string | null | undefined): number => {
  if (typeof str !== 'string' || !str) return 0;
  // 1. Remove all thousand separators (dots).
  // 2. Replace the decimal comma with a dot.
  const cleanStr = str.replace(/\./g, '').replace(',', '.');
  const num = parseFloat(cleanStr);
  return isNaN(num) ? 0 : num;
};
