export function Brand({ inverse = false, className = 'w-[202px]' }: { inverse?: boolean; className?: string }) {
  return <img className={`block h-auto max-w-full object-contain ${className}`} src={inverse ? '/brand/comfort-skin-white.svg' : '/brand/comfort-skin-black.svg'} alt="Comfort Skin" width="202" height="36" />;
}
