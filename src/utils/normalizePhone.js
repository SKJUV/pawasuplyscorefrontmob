// Normalise un numéro camerounais pour l'API (indicatif 237).
export function normalizePhone(input) {
  const digits = String(input).replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('237')) return digits;
  // Numéro local : 9 chiffres commençant par 6
  if (/^6\d{8}$/.test(digits)) return `237${digits}`;
  return digits;
}
