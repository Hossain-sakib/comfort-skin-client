import { ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import { money } from '../../lib/api';
import { rowId, string, type Row } from './model';
import { AdminButton, adminActionClass } from './ui';

export function ExistingVariants({ productId, variants, error, onEdit }: { productId: string; variants?: Row[]; error: string; onEdit?: (variant: Row) => void }) {
  const byColour = new Map<string, Row[]>();
  for (const variant of variants ?? []) {
    const colour = string(variant.color);
    const matches = byColour.get(colour);
    if (matches) matches.push(variant);
    else byColour.set(colour, [variant]);
  }
  return <div className="grid gap-2">
    <div className="flex flex-wrap items-center justify-between gap-2">
      {error ? <p className="text-sm text-neutral-700" role="alert">Could not load variants. {error}</p>
        : <p className="text-sm text-neutral-700">{!variants ? 'Loading variants…' : variants.length
          ? `${variants.length} ${variants.length === 1 ? 'variant' : 'variants'} across ${byColour.size} ${byColour.size === 1 ? 'colour' : 'colours'}`
          : 'This product has no variants yet.'}</p>}
      <Link className={adminActionClass('secondary', 'small')} to={`/admin/variants?product=${encodeURIComponent(productId)}`}>Manage variants</Link>
    </div>
    {byColour.size > 0 && <ul className="divide-y divide-neutral-200 rounded-md border border-neutral-200">
      {[...byColour].sort(([a], [b]) => a.localeCompare(b)).map(([colour, rows]) => <li key={colour}>
        <details className="@container group px-3 py-2 sm:px-4">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 text-sm [&::-webkit-details-marker]:hidden">
            <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3 gap-y-1">
              <strong className="wrap-anywhere">{colour}</strong>
              <span className="text-xs text-neutral-600">{[...new Set(rows.map(row => string(row.size)))].join(', ')}</span>
            </div>
            <ChevronDown className="shrink-0 group-open:rotate-180" size={16} aria-hidden="true" />
          </summary>
          <div className="mt-1 rounded-md border border-neutral-200">
            <div aria-hidden="true" className="hidden grid-cols-[3rem_minmax(0,1fr)_7rem_4.5rem] gap-3 bg-neutral-50 px-3 py-2 text-xs font-semibold text-neutral-600 @min-[31rem]:grid">
              <span>Size</span><span>SKU</span><span className="text-right">Price</span>{onEdit && <span className="text-right">Action</span>}
            </div>
            <ul className="divide-y divide-neutral-200 text-sm">
              {rows.map(row => <li className="grid grid-cols-[2.25rem_minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 border-t border-neutral-100 px-2 py-2 first:border-t-0 @min-[31rem]:grid-cols-[3rem_minmax(0,1fr)_7rem_4.5rem] @min-[31rem]:gap-x-3 @min-[31rem]:px-3" key={rowId(row)}>
                <strong className="col-start-1 row-start-1 self-start @min-[31rem]:self-center">{string(row.size)}</strong>
                <div className="col-start-2 row-start-1 min-w-0 wrap-anywhere">
                  <span>{string(row.sku)}</span>
                  {!row.active && <span className="block text-xs text-neutral-600">Inactive</span>}
                </div>
                <span className="col-start-2 row-start-2 tabular-nums @min-[31rem]:col-start-3 @min-[31rem]:row-start-1 @min-[31rem]:text-right">{money(Number(row.price))}</span>
                {onEdit && <AdminButton size="small" className="col-start-3 row-start-1 row-span-2 justify-self-end @min-[31rem]:col-start-4 @min-[31rem]:row-span-1" aria-label={`Edit ${string(row.sku)}`} onClick={() => onEdit(row)}>Edit</AdminButton>}
              </li>)}
            </ul>
          </div>
        </details>
      </li>)}
    </ul>}
  </div>;
}
