import { manualPaymentLabels } from '../payments/manual';
import { Preloader } from '../../components/Preloader';
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Box, CheckCircle2, Truck } from 'lucide-react';
import { api, money } from '../../lib/api';
import { Failure, Page } from '../../components/Page';
import { formText } from '../../lib/forms';
import { orderReference, type Order } from './model';
import { bangladeshDate, errorMessage, jsonBody, useResource } from '../storefront/model';
import { blank, buttonPrimary, field, fieldControl, inlineActions as inline, narrowStack as narrow, notice, outlinedPanel as panel, primarySubmit as submitButton, stacked as stack, underlinedLink } from '../storefront/styles';

const status = 'inline-flex items-center gap-[.35rem] border border-neutral-300 bg-neutral-200 px-[.55rem] py-1 text-[.85rem] whitespace-nowrap capitalize';

function OrderSummary({ order }: { order: Order }) {
  const payment = order.manualPayment;
  const deadline = order.expiresAt ? new Date(order.expiresAt) : undefined;
  const canTransfer = order.status === 'placed' && order.paymentStatus === 'pending' && deadline && deadline.valueOf() > Date.now();
  const created = order.createdAt ? new Date(order.createdAt) : undefined;
  const date = created && !Number.isNaN(created.valueOf()) ? bangladeshDate.format(created) : '';
  return <section className={panel}>
    <header className={inline}>
      <h2 className="font-display text-[1.3rem] font-bold tracking-[-.04em] [overflow-wrap:anywhere]">Order {orderReference(order)}</h2>
      {order.fulfillmentStatus ?? order.status ? <span className={status}><Box size={14} aria-hidden="true" />{(order.fulfillmentStatus ?? order.status)?.replaceAll('_',' ')}</span> : null}
      {order.paymentStatus && <span className={status}>Payment {order.paymentStatus.replaceAll('_',' ')}</span>}
    </header>
    {date && <p>Placed {date}</p>}
    {payment && canTransfer && <div className="grid gap-2 rounded-md bg-neutral-100 p-3 text-sm wrap-anywhere">
      <strong>{manualPaymentLabels[payment.provider]} manual transfer</strong>
      <p className="whitespace-pre-line">{payment.recipient} ({payment.accountType} account)</p>
      {payment.instructions && <p className="whitespace-pre-line">{payment.instructions}</p>}
      <p>Transfer before {bangladeshDate.format(deadline)}. Include your order reference if the payment app asks for one.</p>
      <p>Payment stays pending until Comfort Skin verifies the transfer.</p>
    </div>}
    {order.trackingNumber && <p className="[overflow-wrap:anywhere]"><Truck className="inline align-[-.15em]" size={15} aria-hidden="true" /> {order.carrier ? order.carrier + ' · ' : ''}Tracking number {order.trackingNumber}</p>}
    {order.packingInstructions && <div className="rounded-md bg-neutral-100 p-3 text-sm"><strong>Box packing</strong><p className="mt-1 whitespace-pre-line">{order.packingInstructions}</p></div>}
    {order.items && order.items.length > 0 && <div className="max-w-full overflow-x-auto" role="region" aria-label="Order items" tabIndex={0}><table className="w-full min-w-72 border-collapse text-left [&_td]:border-b [&_td]:border-neutral-300 [&_td]:p-3 [&_td]:align-top [&_td]:leading-snug [&_th]:border-b [&_th]:border-neutral-300 [&_th]:p-3 [&_th]:text-sm [&_th]:text-neutral-700">
      <thead><tr><th scope="col">Item</th><th scope="col">Qty</th><th scope="col">Amount</th></tr></thead>
      <tbody>{order.items.map((item,index) => {
        const amount = item.total ?? (typeof item.unitPrice === 'number' ? item.unitPrice * item.quantity : undefined);
        return <tr key={item.id ?? item.variantId ?? index}>
          <td>{item.productName ?? item.name ?? item.sku ?? 'Underwear'}<br /><small className="text-neutral-600">{[item.color,item.size].filter(Boolean).join(' · ')}</small></td>
          <td>{item.quantity}</td><td className="whitespace-nowrap tabular-nums">{typeof amount === 'number' ? money(amount) : '—'}</td>
        </tr>;
      })}</tbody>
    </table></div>}
    {typeof order.subtotal === 'number' && <p>Subtotal {money(order.subtotal)}</p>}
    {typeof order.shipping === 'number' && <p>{order.shippingMethod ?? 'Delivery'} {money(order.shipping)}</p>}
    {Boolean(order.discount) && <p>Discount −{money(order.discount ?? 0)}</p>}
    {typeof order.total === 'number' && <p><strong>Total {money(order.total)}</strong></p>}
    {order.paymentMethod && <p>{order.paymentMethod === 'cod' ? 'Cash on delivery' : 'Manual payment'}</p>}
  </section>;
}

export function OrderPage() {
  const { reference } = useParams();
  const location = useLocation();
  const display = (location.state as { order?: Order } | null)?.order;
  const track = `/track?reference=${encodeURIComponent(reference ?? '')}`;
  if (!display) return <Page title={reference ? `Order ${reference}` : 'Order confirmation'}>
    <Link className={buttonPrimary} to={track}>Track this order</Link>
  </Page>;
  return <Page title="Order confirmed" summary="Keep your order reference and use the mobile number from checkout to track delivery.">
    <div className={narrow}>
      <div className={`${notice} ${inline}`} role="status"><CheckCircle2 size={20} aria-hidden="true" /> Your order has been placed.</div>
      <OrderSummary order={display} />
      <div className={inline}><Link className={buttonPrimary} to="/shop">Continue shopping</Link><Link className={underlinedLink} to={track}>Track order</Link></div>
    </div>
  </Page>;
}

export function TrackPage() {
  const location = useLocation();
  const initial = new URLSearchParams(location.search).get('reference') ?? '';
  const [order, setOrder] = useState<Order>();
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  async function track(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setOrder(undefined);
    setStatus('');
    const data = new FormData(event.currentTarget);
    try {
      const reference = formText(data,'reference');
      const phone = formText(data,'phone').replace(/[\s-]/g, '');
      const result = await api<Order>('/orders/track', jsonBody('POST',{code:reference,phone}));
      setOrder(result);
    } catch (error) {
      setStatus(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  return <Page title="Track an order" summary="Enter the order reference and the mobile number you used at checkout.">
    <div className={narrow}>
      <form className={stack} onSubmit={(event) => void track(event)}>
        <label className={field}>Order reference<input className={fieldControl} name="reference" defaultValue={initial} required autoCapitalize="characters" /></label>
        <label className={field}>Mobile number<input className={fieldControl} name="phone" type="tel" autoComplete="tel" inputMode="tel" required /></label>
        {status && <Failure message={status} />}
        <button className={submitButton} type="submit" disabled={busy}>{busy ? 'Looking up…' : 'Find order'}</button>
      </form>
      {order && <OrderSummary order={order} />}
    </div>
  </Page>;
}

export function AccountHistory() {
  const result = useResource<Order[]>('/orders');
  if (result.error) return <Failure message={result.error} retry={result.retry} />;
  if (!result.data) return <Preloader label="Loading orders…" />;
  if (!result.data.length) return <p className={blank}>You have no orders yet.</p>;
  return <div className={stack}>{result.data.map((order) => <OrderSummary key={order.id} order={order} />)}</div>;
}
