import { format, parseISO, isValid } from 'date-fns';
import { fr } from 'date-fns/locale';

export function formatDate(date: string | Date | undefined, pattern = 'dd/MM/yyyy') {
  if (!date) return '—';
  const d = typeof date === 'string' ? parseISO(date) : date;
  if (!isValid(d)) return '—';
  return format(d, pattern, { locale: fr });
}

export function formatDateTime(date: string | Date | undefined) {
  return formatDate(date, 'dd/MM/yyyy HH:mm');
}

export function formatCurrency(amount: number | undefined) {
  if (amount === undefined || amount === null) return '—';
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(amount);
}

export function generateReference(prefix = 'HX') {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = (now.getMonth() + 1).toString().padStart(2, '0');
  const rand = Math.floor(Math.random() * 9000 + 1000);
  return `${prefix}-${y}${m}-${rand}`;
}
