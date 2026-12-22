import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
}

export function formatTime(date: string | Date): string {
  return new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date));
}

export function getInitials(
  firstName?: string | null,
  lastName?: string | null,
  fallback?: string | null
): string {
  const first = (firstName || '').trim();
  const last = (lastName || '').trim();
  const combined = `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
  if (combined) return combined;
  const fb = (fallback || '').trim();
  return fb ? fb.slice(0, 2).toUpperCase() : 'U';
}
