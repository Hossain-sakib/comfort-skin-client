export function Brand({ inverse = false, className = 'w-[202px]' }: { inverse?: boolean; className?: string }) {
  return <span className={`inline-flex max-w-full items-center gap-1.5 ${className}`}>
    <img className={`aspect-square h-auto w-[30%] max-w-12 shrink-0 object-contain ${inverse ? 'rounded-md bg-[#eeeeee] p-0.5' : ''}`} src="/brand/comfort-skin-logo.webp" alt="" width="256" height="256" />
    <span className="whitespace-nowrap text-[.67rem] font-[780] tracking-[-.045em] min-[371px]:text-[.76rem] min-[881px]:text-[.895rem]">Comfort Skin</span>
  </span>;
}
