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
    <header className="mb-6 border-b border-neutral-200 pb-5 sm:mb-8">
      <h1 className="font-display text-[clamp(2rem,4vw,4.25rem)] leading-[.98] font-[730] tracking-[-.064em] text-balance wrap-anywhere">{title}</h1>
      {summary && <p className="mt-3 max-w-[65ch] leading-relaxed wrap-anywhere text-[#505050]">{summary}</p>}
    </header>
    {children}
  </section>;
}
