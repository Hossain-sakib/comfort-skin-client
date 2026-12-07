import type { User } from '../../lib/api';

export type ContactKind = 'email' | 'phone';

export interface VerifiedContact {
  kind: ContactKind;
  contact: string;
}

export interface VerificationSettings {
  shippingFee: number;
  verificationRequired?: boolean;
  verificationMethods?: ContactKind[];
}

export interface VerificationResult {
  verified: VerifiedContact;
  user?: User;
}

export function normalizeContact(kind: ContactKind, contact: string): string {
  const value = contact.trim();
  if (kind === 'email') return value.toLowerCase();
  const mobile = value.replace(/[ .()-]/g, '');
  if (mobile.startsWith('0')) return '+88' + mobile;
  return mobile && !mobile.startsWith('+') ? '+' + mobile : mobile;
}

export function isContactValid(kind: ContactKind, value: string): boolean {
  const normalized = normalizeContact(kind, value);
  return kind === 'email'
    ? normalized.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)
    : /^\+8801[3-9]\d{8}$/.test(normalized);
}

export function contactMatches(proof: VerifiedContact | null | undefined, kind: ContactKind, contact: string): boolean {
  return proof?.kind === kind && isContactValid(kind, contact) &&
    normalizeContact(kind, proof.contact) === normalizeContact(kind, contact);
}

export function profileContact(user: User | null | undefined): VerifiedContact | null {
  if (user?.role !== 'customer') return null;
  if (user.email) return { kind: 'email', contact: user.email };
  return user.phone ? { kind: 'phone', contact: user.phone } : null;
}

export const contactLabel = (kind: ContactKind) => kind === 'email' ? 'Email' : 'Mobile number';
