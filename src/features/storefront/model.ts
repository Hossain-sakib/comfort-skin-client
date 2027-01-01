import type { InformationBlock } from '../catalog/product-information';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, type User } from '../../lib/api';

export type EntityId = string | number;

export interface Variant {
  id: EntityId;
  sku: string;
  brand?: string;
  size: string;
  color: string;
  pack: number;
  price: number;
  availability: number;
  swatchBody?: string | null;
  swatchBand?: string | null;
}

export interface ProductImage {
  url: string;
  src?: string;
  alt: string;
  kind?: 'product' | 'packaging';
  color?: string;
  colors?: string[];
  brand?: string;
}

export interface Product {
  id: EntityId;
  slug: string;
  name: string;
  description: string;
  type?: string;
  category?: string | Collection;
  collections?: (string | Collection)[];
  images: (string | ProductImage)[];
  information?: InformationBlock[];
  highlights?: string;
  fitNotes?: string;
  material?: string;
  care?: string;
  sizeGuide?: string;
  demo?: boolean;
  featured?: boolean;
  preview?: boolean;
  packOptions?: { pack: number; price: number }[];
  price?: number;
  variants?: Variant[];
}

export interface Collection {
  id: EntityId;
  slug: string;
  name: string;
  description?: string;
}

export interface CartItem {
  variantId: EntityId;
  slug: string;
  name: string;
  image: string;
  size: string;
  color: string;
  pack: number;
  price: number;
  quantity: number;
  availability?: number;
  components?: { variantId: EntityId; quantity: number; color: string }[];
}

interface CartState {
  items: CartItem[];
  add: (item: CartItem) => void;
  update: (id: EntityId, quantity: number) => void;
  clear: () => void;
}

interface AccountState {
  user: User | null | undefined;
  setUser: (user: User | null) => void;
}

export const CartContext = createContext<CartState | null>(null);
export const AccountContext = createContext<AccountState | null>(null);

export function useCart() {
  const cart = useContext(CartContext);
  if (!cart) throw new Error('The shopping cart is unavailable.');
  return cart;
}

export function canOpenOwnerDashboard(user: User | null | undefined) {
  return user?.role === 'admin' && user.email?.toLowerCase() === 'shop@comfortskinbd.com';
}

export function useAccount() {
  const account = useContext(AccountContext);
  if (!account) throw new Error('The account session is unavailable.');
  return account;
}

export function loadCart(): CartItem[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem('comfort-skin-cart') ?? '[]');
    if (!Array.isArray(saved)) return [];
    return saved.filter((entry): entry is CartItem =>
      Boolean(entry && (typeof entry.variantId === 'number' || typeof entry.variantId === 'string') &&
        typeof entry.name === 'string' && typeof entry.slug === 'string' &&
        typeof entry.image === 'string' && typeof entry.color === 'string' && typeof entry.size === 'string' &&
        Number.isInteger(entry.price) && entry.price >= 0 && Number.isInteger(entry.quantity) && entry.quantity > 0));
  } catch {
    return [];
  }
}

export function useResource<T>(path: string | undefined) {
  const [result, setResult] = useState<{ path: string | undefined; data?: T; error?: string }>({ path: undefined });
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    void api<T>(path, { signal: controller.signal }).then(
      (data) => { if (!controller.signal.aborted) setResult({ path, data }); },
      (error: unknown) => { if (!controller.signal.aborted) setResult({ path, error: errorMessage(error) }); },
    );
    return () => controller.abort();
  }, [path, revision]);
  const current = result.path === path ? result : undefined;
  const retry = useCallback(() => setRevision(value => value + 1), []);
  return { data: current?.data, error: current?.error, retry };
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong. Try again.';
}

export function sellableVariants(product: Product) {
  const box = product.slug === 'boxer';
  return (product.variants ?? []).filter(variant => variant.pack === (box ? 3 : 1));
}

export function itemPrice(product: Product): number | undefined {
  if (typeof product.price === 'number') return product.price;
  const prices = (product.preview ? product.packOptions ?? [] : sellableVariants(product))
    .map(option => option.price).filter(Number.isFinite);
  return prices.length ? Math.min(...prices) : undefined;
}

export const bangladeshDate = new Intl.DateTimeFormat('en-BD', { dateStyle: 'medium', timeZone: 'Asia/Dhaka' });

export type BannerPlacement = 'home' | 'announcement' | 'collection' | 'wholesale';

export interface Banner {
  id: EntityId;
  placement: BannerPlacement | 'hero';
  headline: string;
  body?: string;
  desktopImage?: string;
  mobileImage?: string;
  desktopImageUrl?: string;
  mobileImageUrl?: string;
  altText?: string;
  alt?: string;
  cta?: string;
  ctaLabel?: string;
  ctaText?: string;
  destination?: string;
  collectionId?: EntityId;
}

export function bannerLink(value: string | undefined, fallback: string) {
  if (!value) return fallback;
  if (value.startsWith('/') && !value.startsWith('//') && !value.includes('\\')) return value;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : fallback;
  } catch {
    return fallback;
  }
}

export function jsonBody(method: 'POST' | 'PATCH' | 'PUT', value: unknown): RequestInit {
  return { method, body: JSON.stringify(value) };
}

export function contentLanguage(text?: string): 'bn' | undefined {
  return text && /[\u0980-\u09ef]/u.test(text) ? 'bn' : undefined;
}
