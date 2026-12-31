import { CloseButton } from '../../components/CloseButton';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';

export const actionGroup = 'flex flex-wrap items-center gap-2';

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950';

export const controlClass = `block min-h-12 w-full min-w-0 max-w-full rounded-md border border-[#afafaf] bg-white px-3 py-2.5 text-base leading-tight font-normal text-neutral-950 sm:text-sm ${focusRing}`;
export const fieldLabelClass = 'grid min-w-0 gap-y-1 text-sm font-semibold';
export const formGridClass = 'grid grid-cols-[repeat(auto-fit,minmax(min(100%,13.75rem),1fr))] items-stretch gap-x-3 gap-y-3';

export function adminActionClass(tone: 'primary' | 'secondary' = 'secondary', size: 'normal' | 'small' | 'icon' = 'normal') {
  const base = `inline-flex max-w-full cursor-pointer items-center justify-center gap-2 rounded-md border text-center text-sm leading-snug font-semibold whitespace-nowrap no-underline motion-safe:transition-colors disabled:cursor-wait disabled:opacity-70 [&>svg]:shrink-0 ${focusRing}`;
  const color = tone === 'primary'
    ? 'border-neutral-950 bg-neutral-950 text-white hover:bg-neutral-800'
    : 'border-neutral-300 bg-white text-neutral-950 hover:bg-neutral-100';
  const dimensions = size === 'icon' ? 'size-11 shrink-0'
    : size === 'small' ? 'h-12 px-3'
      : 'interface-action';
  return `${base} ${color} ${dimensions}`;
}

type AdminButtonProps = ComponentPropsWithoutRef<'button'> & {
  tone?: 'primary' | 'secondary';
  size?: 'normal' | 'small' | 'icon';
};

export function AdminButton({ tone, size, type = 'button', className = '', ...props }: AdminButtonProps) {
  return <button type={type} className={`${adminActionClass(tone, size)} ${className}`} {...props} />;
}

type PanelProps = ComponentPropsWithoutRef<'section'> & { flush?: boolean };

export function AdminPanel({ flush = false, className = '', ...props }: PanelProps) {
  const inset = flush ? 'overflow-hidden' : 'p-4 min-[761px]:p-5';
  return <section className={`min-w-0 rounded-2xl border border-[#dfdfdf] bg-white shadow-[0_1px_2px_#1a191808] ${inset} ${className}`} {...props} />;
}

export function AdminPanelHeading({ children, close, id, as: Heading = 'h2' }: { children: ReactNode; close: () => void; id?: string; as?: 'h1' | 'h2' }) {
  return <div className="mb-4 flex items-center justify-between gap-3">
    <Heading id={id} className="min-w-0 font-display text-xl font-bold tracking-tight wrap-anywhere">{children}</Heading>
    <CloseButton label="Close panel" onClose={close} className="print:hidden" />
  </div>;
}

export function AdminPageHeading({ group, title, children }: { group?: string; title: string; children?: ReactNode }) {
  return <div className="mb-6 flex flex-wrap items-end justify-between gap-3 text-left print:hidden">
    <div className="min-w-0">
      {group && <p className="mb-1 text-sm font-semibold text-neutral-600">{group}</p>}
      <h1 className="m-0 font-display text-[clamp(1.55rem,3vw,2.65rem)] leading-[1.03] font-bold tracking-[-0.05em] wrap-anywhere">{title}</h1>
    </div>
    {children}
  </div>;
}

export function AdminNotice({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return <p role={error ? 'alert' : 'status'} className={`mb-4 rounded-md border-neutral-600 bg-neutral-100 px-3 py-2.5 ${error ? 'border-2' : 'border'}`}>
    {children}
  </p>;
}
