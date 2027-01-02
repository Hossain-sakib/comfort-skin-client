import { useEffect, useState } from 'react';
import { ApiError, api } from '../../lib/api';
import type { CheckoutPayload } from '../orders/model';
import { errorMessage, jsonBody, type EntityId } from '../storefront/model';

interface CheckoutQuote {
  currency: 'BDT';
  items: { variantId: EntityId; productName: string; quantity: number; unitPrice: number }[];
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
}

type QuoteItems = CheckoutPayload['items'];
type DiscountSelection = { code: string; previousCode: string };
type QuoteResult = { quote: CheckoutQuote; appliedCode: string; discountError?: string } | { error: string };

async function requestQuote(items: QuoteItems, selection: DiscountSelection, shippingMethodId: number | undefined, district: string | undefined, signal: AbortSignal): Promise<QuoteResult> {
  async function fetchQuote(discountCode?: string) {
    const quote = await api<CheckoutQuote>('/checkout/quote', { ...jsonBody('POST', { items, discountCode, shippingMethodId, district }), signal });
    if (!quote) throw new Error('We could not confirm your order total. Try again.');
    return quote;
  }

  let discountError: string | undefined;
  for (const code of new Set([selection.code, selection.previousCode])) {
    if (!code) continue;
    try {
      return { quote: await fetchQuote(code), appliedCode: code, discountError };
    } catch (error) {
      if (signal.aborted || !(error instanceof ApiError && /^Discount code\b|^discountCode:/i.test(error.message))) throw error;
      discountError ??= error.message;
    }
  }
  return { quote: await fetchQuote(), appliedCode: '', discountError };
}

export function useCheckoutQuote(items: QuoteItems, shippingMethodId?: number, district?: string, enabled = true) {
  const [selection, setSelection] = useState<DiscountSelection>({ code: '', previousCode: '' });
  const [saved, setSaved] = useState<{ items: QuoteItems; selection: DiscountSelection; shippingMethodId?: number; district?: string; result: QuoteResult }>();

  useEffect(() => {
    if (!enabled || !items.length) return;
    const controller = new AbortController();
    const store = (result: QuoteResult) => {
      if (!controller.signal.aborted) setSaved({ items, selection, shippingMethodId, district, result });
    };
    void requestQuote(items, selection, shippingMethodId, district, controller.signal).then(store, (error: unknown) => store({ error: errorMessage(error) }));
    return () => controller.abort();
  }, [items, selection, shippingMethodId, district, enabled]);

  const current = enabled && saved?.items === items && saved.selection === selection && saved.shippingMethodId === shippingMethodId && saved.district === district ? saved.result : undefined;
  const accepted = current && 'quote' in current ? current : undefined;
  return {
    quote: accepted?.quote,
    appliedCode: accepted?.appliedCode ?? '',
    pendingCode: current ? '' : selection.code,
    discountError: accepted?.discountError,
    error: current && 'error' in current ? current.error : undefined,
    apply: (code: string) => setSelection({ code, previousCode: code ? accepted?.appliedCode ?? selection.previousCode : '' }),
    retry: () => setSelection((previous) => ({ ...previous })),
  };
}
