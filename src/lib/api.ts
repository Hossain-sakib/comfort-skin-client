export type Role = 'admin' | 'inventory' | 'orders' | 'finance' | 'marketing' | 'customer';

export interface User {
  id: string | number;
  name: string;
  email: string | null;
  phone?: string | null;
  contactVerified?: boolean;
  photoVersion?: string | null;
  role: Role;
}

export const apiBase = import.meta.env.VITE_API_BASE ?? '/api';

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');
  if (typeof options.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(apiBase + path, { ...options, headers, credentials: 'include' });
  if (response.status === 204) return undefined as T;

  const type = response.headers.get('content-type')?.toLowerCase() ?? '';
  let data;
  if (type.includes('json')) {
    try {
      data = await response.json();
    } catch (error) {
      if (options.signal?.aborted) throw error;
      if (response.ok) throw new ApiError(response.status, 'The server returned an unreadable response. Try again.');
    }
  } else if (response.ok) {
    throw new ApiError(response.status, 'The server returned an unexpected response. Try again.');
  }
  if (!response.ok) {
    const message = data?.message ?? data?.error;
    throw new ApiError(response.status, typeof message === 'string' ? message : `Request failed (${response.status}).`);
  }
  return data as T;
}

const bdt = new Intl.NumberFormat('en-BD', { style: 'currency', currency: 'BDT', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 2 });

export function money(paisa: number): string {
  return bdt.format(paisa / 100);
}
