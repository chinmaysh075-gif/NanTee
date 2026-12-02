export const NANTEE_WHATSAPP = '918095124534';
export const DEFAULT_UPI_ID = '8095124534@upi';
export const DEFAULT_UPI_NAME = 'NanTee';

export const TEE_COLORS = {
  Black: '#252525',
  White: '#f7f4eb',
  Olive: '#65734b',
  Sand: '#d9c9a3',
  Blue: '#293e53',
  Charcoal: '#363636',
  Navy: '#1e2c3d',
};

export const LIGHT_TEE_COLORS = ['White', 'Sand'];

export function cleanPhone(value = '') {
  let digits = String(value).replace(/[^\d]/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

export function formatINR(rupees) {
  return `₹${Number(rupees || 0).toLocaleString('en-IN')}`;
}

export function buildWhatsAppUrl(message, phone = NANTEE_WHATSAPP) {
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
