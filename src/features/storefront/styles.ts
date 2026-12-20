export const contentWidth = 'w-full px-[clamp(1rem,3.8vw,6rem)]';
export const pageSection = `${contentWidth} min-h-[48vh] min-w-0 scroll-mt-20 py-[clamp(1.5rem,4vw,3.5rem)]`;

const buttonBase = 'inline-flex min-h-12 min-w-0 max-w-full items-center justify-center rounded-md border px-5 py-2.5 text-center text-sm leading-snug font-[670] whitespace-nowrap no-underline motion-safe:transition-colors';

export const buttonPrimary = `${buttonBase} border-[#283329] bg-[#283329] text-white hover:bg-[#3c4c3e] disabled:hover:bg-[#283329]`;
export const buttonOutline = `${buttonBase} border-[#111] text-[#111] hover:bg-[#ebebeb] disabled:hover:bg-transparent`;
export const buttonWhite = `${buttonBase} border-white bg-white text-[#111] hover:bg-[#e8e8e8] disabled:hover:bg-white`;
export const underlinedLink = 'inline-flex min-h-10 items-center underline underline-offset-[.26em]';

export const kicker = 'text-[.78rem] font-bold tracking-[.19em] uppercase';
export const copy = 'grid max-w-[72ch] gap-4 leading-[1.6] [&_p+p]:mt-3';
export const blank = 'space-y-3 rounded-2xl bg-[#f0f0f0] px-5 py-8';
export const notice = 'rounded-xl border border-[#d4d4d4] bg-[#f4f4f4] px-4 py-3 leading-snug wrap-anywhere [&_svg]:inline [&_svg]:align-[-.15em]';
export const field = 'grid min-w-0 gap-[.35rem] text-[.92rem] font-[630] text-[#232323]';
export const fieldControl = 'min-h-12 w-full min-w-0 max-w-full rounded-md border border-[#afafaf] bg-white px-3 py-2.5 text-base leading-snug font-[450] text-[#141414] placeholder:text-[#6b6b6b] focus-visible:border-[#232323] sm:text-sm';

export const shoppingColumns = 'grid min-w-0 grid-cols-[minmax(0,1fr)] items-start gap-[clamp(1.2rem,5vw,5rem)] md:grid-cols-[minmax(0,1.4fr)_minmax(0,.9fr)]';
export const stacked = 'grid gap-4';
export const narrowStack = `${stacked} max-w-[580px]`;
export const outlinedPanel = `${stacked} min-w-0 rounded-md border border-neutral-200 bg-white p-[clamp(.9rem,3vw,1.25rem)]`;
export const inlineActions = 'flex min-w-0 flex-wrap items-center gap-2.5';
export const fieldSet = 'grid m-0 min-w-0 gap-[.9rem] rounded-md border border-neutral-200 bg-white p-[clamp(.8rem,3vw,1.2rem)]';
export const fieldLegend = 'px-[.35rem] text-[1.05rem] font-[760]';
export const optionalLabel = 'font-normal leading-[1.45] text-neutral-600';
export const primarySubmit = `${buttonPrimary} disabled:cursor-not-allowed disabled:opacity-50`;

export const campaignActions = 'flex min-w-0 flex-wrap items-center gap-2 [&>*]:h-12 [&>*]:w-full sm:[&>*]:w-48 [&>*]:max-w-full [&>*]:rounded-md [&>*]:px-3 [&>*]:whitespace-nowrap';
