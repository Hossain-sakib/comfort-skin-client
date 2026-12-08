import type { ReactNode } from 'react';
import { CircleAlert } from 'lucide-react';
import { buttonOutline, notice, pageSection } from '../features/storefront/styles';

export function Failure({ message, retry }: { message: string; retry?: () => void }) {
  return <div className="grid gap-[.55rem]">
    <p className={`${notice} border-[#333] font-[630]`} role="alert"><CircleAlert size={16} aria-hidden="true" /> {message}</p>
    {retry && <button className={buttonOutline} onClick={retry} type="button">Try again</button>}
  </div>;
}

export function Page({ title, children, summary }: { title: string; children: ReactNode; summary?: string }) {
  return <section className={pageSection}>
    <header className="mb-6">
      <h1 className="font-display text-[clamp(2.4rem,6.1vw,5.8rem)] leading-[.98] font-[790] tracking-[-.065em] text-balance wrap-anywhere">{title}</h1>
      {summary && <p className="mt-3 max-w-[65ch] leading-relaxed wrap-anywhere text-[#554f48]">{summary}</p>}
    </header>
    {children}
  </section>;
}
