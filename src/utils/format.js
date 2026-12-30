const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/;
const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const pad = (value) => String(value).padStart(2, '0');

/**
 * Formats the server's dates by their own digits. Going through `new Date()` would
 * read "2025-01-10" as UTC and show the day before in Brazil.
 */
export function formatDate(value, { time = false } = {}) {
  if (!value) return 'Não informada';
  const match = ISO_DATE.exec(value);
  if (!match) return String(value);
  const [, year, month, day, hour, minute] = match;
  const date = `${day}/${month}/${year}`;
  return time && hour ? `${date} ${hour}:${minute}` : date;
}

export const formatDateTime = (value) => formatDate(value, { time: true });

export const toIsoDate = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const toIsoDateTime = (date) =>
  `${toIsoDate(date)} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;

/** Accepts "1.234,56" and "1234.56". Returns null when it is not a number. */
export function parseDecimal(value) {
  const text = String(value ?? '').trim();
  const normalized = text.includes(',') ? text.replace(/\./g, '').replace(',', '.') : text;
  return /^\d+(\.\d+)?$/.test(normalized) ? Number(normalized) : null;
}

export const toNumber = (value) => Number.parseFloat(value) || 0;

export const formatMoney = (value) => currency.format(toNumber(value)).replace(/\u00a0/g, ' ');

export const onlyDigits = (value) => String(value ?? '').replace(/\D/g, '');

export function formatCpf(value) {
  return onlyDigits(value)
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

export function isValidCpf(value) {
  const digits = onlyDigits(value);
  if (digits.length !== 11 || /^(\d)\1+$/.test(digits)) return false;
  return [9, 10].every((length) => {
    let sum = 0;
    for (let i = 0; i < length; i += 1) sum += Number(digits[i]) * (length + 1 - i);
    return ((sum * 10) % 11) % 10 === Number(digits[length]);
  });
}

export function isNewerVersion(candidate, current) {
  const [a, b] = [candidate, current].map((version) => String(version).split('.').map(Number));
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0);
  }
  return false;
}
