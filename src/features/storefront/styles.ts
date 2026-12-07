export const contentWidth = 'mx-auto w-full max-w-[1500px] px-[clamp(1rem,3.8vw,4.5rem)]';
export const pageSection = `${contentWidth} min-h-[48vh] py-[clamp(1.9rem,4.6vw,4.5rem)]`;

const buttonBase = 'inline-flex min-h-[47px] min-w-[110px] items-center justify-center border px-[1.1rem] py-[.7rem] text-center font-[670] no-underline';

export const buttonPrimary = `${buttonBase} border-[#111] bg-[#111] text-white hover:bg-[#333] disabled:hover:bg-[#111]`;
export const buttonOutline = `${buttonBase} border-[#111] text-[#111] hover:bg-[#ebebeb] disabled:hover:bg-transparent`;
export const buttonWhite = `${buttonBase} border-white bg-white text-[#111] hover:bg-[#e8e8e8] disabled:hover:bg-white`;
export const underlinedLink = 'inline-flex min-h-10 items-center underline underline-offset-[.26em]';

export const kicker = 'text-[.78rem] font-bold tracking-[.19em] uppercase';
export const copy = 'grid max-w-[72ch] gap-4 leading-[1.6] [&_p+p]:mt-3';
export const blank = 'space-y-3 bg-[#f6f6f6] px-5 py-8';
export const notice = 'border border-[#d9d9d9] bg-[#f7f7f7] px-4 py-[.85rem] leading-[1.45] [&_svg]:inline [&_svg]:align-[-.15em]';
export const field = 'grid min-w-0 gap-[.35rem] text-[.92rem] font-[630] text-[#232323]';
export const fieldControl = 'min-h-11 w-full border border-[#888] bg-white px-[.65rem] py-[.55rem] font-[450] text-[#141414]';

export const shoppingColumns = 'grid items-start gap-[clamp(1.2rem,5vw,5rem)] min-[621px]:grid-cols-[minmax(0,1.4fr)_minmax(240px,.85fr)]';
export const stacked = 'grid gap-4';
export const narrowStack = `${stacked} max-w-[580px]`;
export const outlinedPanel = `${stacked} border border-neutral-300 p-[1.2rem]`;
export const inlineActions = 'flex flex-wrap items-center gap-3';
export const fieldSet = 'grid m-0 min-w-0 gap-[.9rem] border border-neutral-300 p-[1.15rem]';
export const fieldLegend = 'px-[.35rem] text-[1.05rem] font-[760]';
export const optionalLabel = 'font-normal leading-[1.45] text-neutral-600';
export const primarySubmit = `${buttonPrimary} disabled:cursor-not-allowed disabled:opacity-50`;
