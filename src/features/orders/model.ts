import type { ManualPaymentOption, ManualPaymentProvider } from '../payments/manual';
import type { EntityId } from '../storefront/model';

export interface Address {
  name: string;
  phone: string;
  email: string;
  street: string;
  area: string;
  district: string;
  division: string;
  postalCode?: string;
}

export interface CheckoutPayload {
  items: { variantId: EntityId; quantity: number }[];
  address: Address;
  paymentMethod: 'cod' | 'manual';
  manualProvider?: ManualPaymentProvider;
  shippingMethodId?: number;
  discountCode?: string;
}

interface OrderLine {
  id?: EntityId;
  variantId?: EntityId;
  name?: string;
  productName?: string;
  sku?: string;
  color?: string;
  size?: string;
  pack?: number;
  packSize?: number;
  quantity: number;
  unitPrice?: number;
  total?: number;
}

export interface Order {
  packingInstructions?: string;
  id: EntityId;
  reference?: string;
  code?: string;
  number?: string;
  orderNumber?: string;
  accessToken?: string;
  trackingToken?: string;
  guestToken?: string;
  createdAt?: string;
  channel?: string;
  status?: string;
  fulfillmentStatus?: string;
  paymentStatus?: string;
  paymentMethod?: string;
  manualPayment?: ManualPaymentOption;
  expiresAt?: string;
  subtotal?: number;
  discount?: number;
  shipping?: number;
  shippingMethod?: string;
  deliveryFee?: number;
  total?: number;
  trackingNumber?: string;
  carrier?: string;
  items?: OrderLine[];
  address?: Address;
}

export function freshKey() {
  const bytes = crypto.getRandomValues(new Uint8Array(18));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function persistedKey(payload: CheckoutPayload) {
  const key = freshKey();
  if (!crypto.subtle) return key;
  try {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(payload)));
    const fingerprint = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
    const previous = sessionStorage.getItem('comfort-skin-checkout-key');
    if (previous?.startsWith(fingerprint + ':')) return previous.slice(fingerprint.length + 1);
    sessionStorage.setItem('comfort-skin-checkout-key', fingerprint + ':' + key);
  } catch {
    // The current tab can still retry with the in-memory key.
  }
  return key;
}

export function orderReference(order: Order) {
  return order.reference ?? order.code ?? order.orderNumber ?? order.number ?? String(order.id);
}

export function readOrderResponse(value: Order | { order: Order; accessToken?: string; guestToken?: string; trackingToken?: string }): Order {
  if ('order' in value) return {
    ...value.order,
    accessToken: value.accessToken ?? value.guestToken ?? value.trackingToken ?? value.order.accessToken ?? value.order.guestToken,
  };
  return value;
}
