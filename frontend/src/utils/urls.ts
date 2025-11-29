// src/utils/urls.ts
import { API_BASE } from '@/api/client';

// API_BASE like "http://localhost:3000/api"
export const API_HOST = API_BASE.replace(/\/api$/, '');

export function resolveImageUrl(input?: string | null) {
  if (!input) return '';
  // absolute http(s)
  if (/^https?:\/\//i.test(input)) return input;
  // /uploads or uploads → host + path
  if (input.startsWith('/uploads')) return `${API_HOST}${input}`;
  if (input.startsWith('uploads')) return `${API_HOST}/${input}`;
  // anything else → absolute under API host
  return `${API_HOST}/${input.replace(/^\.?\//, '')}`;
}
