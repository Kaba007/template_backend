// fe/src/utils/czechLocalization.js

/**
 * Czech localization utilities for number and date formatting
 */

/**
 * Format number with Czech thousand separator (space)
 * Example: 50000 -> "50 000"
 */
export const formatCzechNumber = (number) => {
  if (number === null || number === undefined) return '0';

  const num = typeof number === 'string' ? parseFloat(number) : number;
  if (isNaN(num)) return '0';

  // Format with space as thousand separator
  return num.toLocaleString('cs-CZ', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).replace(/\s/g, ' '); // Ensure non-breaking space
};

/**
 * Format currency in Czech format
 * Example: 50000 -> "50 000 Kč"
 */
export const formatCzechCurrency = (amount, currency = 'Kč') => {
  if (amount === null || amount === undefined) return `0 ${currency}`;

  const formatted = formatCzechNumber(amount);
  return `${formatted} ${currency}`;
};

/**
 * Format percentage with Czech decimal separator
 * Example: 15.5 -> "15,5 %"
 */
export const formatCzechPercentage = (value, decimals = 1) => {
  if (value === null || value === undefined) return '0 %';

  const num = typeof value === 'string' ? parseFloat(value) : value;
  if (isNaN(num)) return '0 %';

  return `${num.toFixed(decimals).replace('.', ',')} %`;
};

/**
 * Format date in Czech format
 * Example: 2025-01-15 -> "15. 1. 2025"
 */
export const formatCzechDate = (dateString) => {
  if (!dateString) return '';

  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '';

  return date.toLocaleDateString('cs-CZ', {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  });
};

/**
 * Format date and time in Czech format
 * Example: 2025-01-15T14:30:00 -> "15. 1. 2025 14:30"
 */
export const formatCzechDateTime = (dateString) => {
  if (!dateString) return '';

  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '';

  return date.toLocaleString('cs-CZ', {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

/**
 * Get Czech month name
 */
export const getCzechMonthName = (monthIndex) => {
  const months = [
    'Leden', 'Únor', 'Březen', 'Duben', 'Květen', 'Červen',
    'Červenec', 'Srpen', 'Září', 'Říjen', 'Listopad', 'Prosinec'
  ];
  return months[monthIndex] || '';
};

/**
 * Get short Czech month name
 */
export const getCzechMonthNameShort = (monthIndex) => {
  const months = [
    'Led', 'Úno', 'Bře', 'Dub', 'Kvě', 'Čer',
    'Čvc', 'Srp', 'Zář', 'Říj', 'Lis', 'Pro'
  ];
  return months[monthIndex] || '';
};

/**
 * Format relative time in Czech
 */
export const formatCzechRelativeTime = (dateString) => {
  if (!dateString) return '';

  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now - date) / 1000);

  if (diffInSeconds < 60) return 'právě teď';
  if (diffInSeconds < 3600) {
    const minutes = Math.floor(diffInSeconds / 60);
    return `před ${minutes} min`;
  }
  if (diffInSeconds < 86400) {
    const hours = Math.floor(diffInSeconds / 3600);
    return `před ${hours} h`;
  }
  if (diffInSeconds < 604800) {
    const days = Math.floor(diffInSeconds / 86400);
    return `před ${days} ${days === 1 ? 'dnem' : 'dny'}`;
  }

  return formatCzechDate(dateString);
};

/**
 * Czech VAT mode labels
 */
export const getVATModeLabel = (mode) => {
  const labels = {
    'vat_payer': 'Plátce DPH',
    'non_vat_payer': 'Neplátce DPH',
    'reverse_charge': 'Reverse charge',
    'export_eu': 'Export EU',
    'export_non_eu': 'Export mimo EU',
  };
  return labels[mode] || mode;
};

/**
 * Format days with proper Czech plural
 */
export const formatCzechDays = (days) => {
  if (days === null || days === undefined) return '0 dní';

  const num = Math.floor(days);

  if (num === 1) return '1 den';
  if (num >= 2 && num <= 4) return `${num} dny`;
  return `${num} dní`;
};

/**
 * Parse Czech number format back to number
 * Example: "50 000,50" -> 50000.50
 */
export const parseCzechNumber = (str) => {
  if (!str) return 0;

  const cleaned = str
    .replace(/\s/g, '')  // Remove spaces
    .replace(',', '.');   // Replace comma with dot

  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
};
