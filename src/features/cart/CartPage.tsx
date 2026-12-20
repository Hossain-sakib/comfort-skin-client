import { Link } from 'react-router-dom';
import { money } from '../../lib/api';
import { Page } from '../../components/Page';
import { useCart } from '../storefront/model';
import { blank, buttonPrimary, field, fieldControl, shoppingColumns as columns, stacked as stack, underlinedLink } from '../storefront/styles';
import { OrderSummary, SummaryTotals } from './OrderSummary';

export function CartPage() {
  const { items, update } = useCart();
  return <Page title="Your cart">
    {items.length ? <div className={columns}>
      <div className={stack}>
        {items.map((item) => <article className={`grid items-start gap-[.6rem] border-b border-neutral-300 pb-[.8rem] min-[621px]:gap-[.9rem] ${item.image ? 'grid-cols-[62px_minmax(0,1fr)_auto] min-[621px]:grid-cols-[91px_minmax(0,1fr)_auto]' : 'grid-cols-[minmax(0,1fr)_auto]'}`} key={item.variantId}>
          {item.image && <img className="aspect-square bg-neutral-100 object-cover" src={item.image} alt={item.name} loading="lazy" />}
          <div className="grid gap-[.55rem]">
            <div>
              <h2 className="font-display text-[1.05rem] font-bold"><Link to={`/products/${encodeURIComponent(item.slug)}`}>{item.name}</Link></h2>
              <p className="text-[.88rem] leading-[1.4] text-neutral-600">{item.color} · {item.size} · {item.pack === 1 ? 'Single' : `${item.pack} pack`}</p>
            </div>
            <label className={field}>Quantity
              <input className={`${fieldControl} max-w-[68px]`} type="number" inputMode="numeric" min="1" max={Math.min(item.availability ?? 99,99)} value={item.quantity} onChange={(event) => {
                const quantity = event.currentTarget.valueAsNumber;
                if (Number.isInteger(quantity) && quantity > 0) update(item.variantId,quantity);
              }} aria-label={`Quantity for ${item.name}, size ${item.size}`} />
            </label>
          </div>
          <div className="grid gap-[.55rem]">
            <strong>{money(item.price * item.quantity)}</strong>
            <button className={underlinedLink} type="button" onClick={() => update(item.variantId,0)} aria-label={`Remove ${item.name}, size ${item.size}`}>Remove</button>
          </div>
        </article>)}
        <Link className={underlinedLink} to="/shop">Continue shopping</Link>
      </div>
      <OrderSummary>
        <SummaryTotals subtotal={items.reduce((total, item) => total + item.price * item.quantity, 0)} />
        <Link className={`${buttonPrimary} w-full`} to="/checkout">Checkout</Link>
      </OrderSummary>
    </div> : <div className={blank}>
      <p>Your cart is empty.</p>
      <Link className={buttonPrimary} to="/shop">Shop underwear</Link>
    </div>}
  </Page>;
}
