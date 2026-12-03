export function Brand({ inverse = false }: { inverse?: boolean }) {
  return <img className="cs-wordmark" src={inverse ? '/brand/comfort-skin-white.svg' : '/brand/comfort-skin-black.svg'} alt="Comfort Skin" width="202" height="36" />;
}
