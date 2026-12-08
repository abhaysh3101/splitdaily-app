import {
  Plane,
  Car,
  Utensils,
  Home,
  ShoppingBag,
  Briefcase,
  Sparkles,
} from 'lucide-react';

export const GROUP_CATEGORIES = [
  { id: 'trip', label: 'Trip', icon: Plane, bg: 'bg-sky-100', text: 'text-sky-600', ring: 'ring-sky-500' },
  { id: 'travel', label: 'Travelling', icon: Car, bg: 'bg-indigo-100', text: 'text-indigo-600', ring: 'ring-indigo-500' },
  { id: 'food', label: 'Food & Drinks', icon: Utensils, bg: 'bg-amber-100', text: 'text-amber-600', ring: 'ring-amber-500' },
  { id: 'home', label: 'Home & Rent', icon: Home, bg: 'bg-emerald-100', text: 'text-emerald-600', ring: 'ring-emerald-500' },
  { id: 'shopping', label: 'Shopping', icon: ShoppingBag, bg: 'bg-pink-100', text: 'text-pink-600', ring: 'ring-pink-500' },
  { id: 'office', label: 'Office', icon: Briefcase, bg: 'bg-slate-200', text: 'text-slate-700', ring: 'ring-slate-500' },
  { id: 'other', label: 'Other', icon: Sparkles, bg: 'bg-purple-100', text: 'text-purple-600', ring: 'ring-purple-500' },
];

export function getCategoryMeta(id) {
  return GROUP_CATEGORIES.find((c) => c.id === id) || GROUP_CATEGORIES[0];
}

export function formatDayLabel(dateStr) {
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  if (dateStr === today) return 'Today';
  if (dateStr === yesterday) return 'Yesterday';
  const d = new Date(`${dateStr}T00:00:00`);
  return d.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatMoney(amount, currency = '₹') {
  const num = Math.abs(Number(amount || 0));
  return `${currency}${num.toLocaleString('en-IN', {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}
