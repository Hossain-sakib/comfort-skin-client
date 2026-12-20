import type { ReactNode } from 'react';
import { money } from '../../lib/api';
import type { EntityId } from '../storefront/model';

interface SummaryLine {
  id: EntityId;
  name: string;
  detail: string;
  total: number;
}

export function OrderSummary({ children }: { children: ReactNode }) {
  return <aside className="grid min-w-0 gap-4 rounded-sm border border-neutral-200 border-t-4 border-t-neutral-950 bg-white shadow-sm md:sticky md:top-24 p-[clamp(1rem,3.4vw,1.5rem)]" aria-label="Order summary">
    <h2 className="font-display text-xl font-bold tracking-tight">Order summary</h2>
    {children}
  </aside>;
}

export function SummaryTotals({ subtotal, shipping, discount, total, lines, hideLinesOnMobile }: {
  subtotal: number;
  shipping?: number;
  discount?: number;
  total?: number;
  lines?: SummaryLine[];
  hideLinesOnMobile?: boolean;
}) {
  return <dl className="grid gap-3 text-sm [&>div]:flex [&>div]:items-start [&>div]:justify-between [&>div]:gap-3 [&_dd]:text-right [&_dd]:whitespace-nowrap [&_dd]:tabular-nums">
    {lines?.map((line) => <div className={`border-b border-neutral-200 pb-3 ${hideLinesOnMobile ? 'max-md:hidden!' : ''}`} key={line.id}>
      <dt className="min-w-0 wrap-anywhere">
        <span className="block font-semibold">{line.name}</span>
        <span className="block text-neutral-600">{line.detail}</span>
      </dt>
      <dd>{money(line.total)}</dd>
    </div>)}
    <div><dt>Subtotal</dt><dd>{money(subtotal)}</dd></div>
    <div><dt>Delivery</dt><dd>{typeof shipping === 'number' ? money(shipping) : 'At checkout'}</dd></div>
    {typeof discount === 'number' && discount > 0 && <div><dt>Discount</dt><dd>−{money(discount)}</dd></div>}
    {typeof total === 'number' && <div className="border-t border-neutral-400 pt-3 text-base font-bold"><dt>Total</dt><dd>{money(total)}</dd></div>}
  </dl>;
}
