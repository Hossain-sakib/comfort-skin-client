import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { bannerLink, responsiveMedia, type Banner } from './model';
import { buttonWhite } from './styles';

export function bannerArtwork(banner?: Banner) {
  const mobile = banner?.mobileImage || banner?.mobileImageUrl;
  const desktop = banner?.desktopImage || banner?.desktopImageUrl || mobile;
  return desktop ? { desktop, mobile } : undefined;
}

export function BannerImage({ banner, hero = false }: { banner?: Banner; hero?: boolean }) {
  const artwork = bannerArtwork(banner);
  if (!artwork) return null;
  const { desktop, mobile } = artwork;
  const sizes = hero ? '(max-width: 767px) 100vw, 58vw' : '100vw';
  return <picture className="absolute inset-0 block">
    {mobile && <source media="(max-width: 767px)" srcSet={responsiveMedia(mobile) ?? mobile} sizes={sizes} />}
    <img
      className="block h-full w-full object-cover"
      src={desktop}
      srcSet={responsiveMedia(desktop)}
      sizes={sizes}
      fetchPriority={hero ? 'high' : undefined}
      loading={hero ? undefined : 'lazy'}
      alt={banner?.altText ?? banner?.alt ?? ''}
    />
  </picture>;
}

export const secondaryBannerButton = 'inline-flex min-h-12 min-w-0 items-center justify-center rounded-md border border-neutral-500 bg-neutral-800 px-2 py-2 text-center text-sm font-semibold wrap-anywhere text-white no-underline hover:bg-neutral-700 motion-safe:transition-colors';

export function BannerFrame({ artwork, children, actions, featured = false, fullImage = false }: {
  artwork: ReactNode;
  children: ReactNode;
  actions: ReactNode;
  featured?: boolean;
  fullImage?: boolean;
}) {
  return <section className={`grid overflow-hidden rounded-md bg-neutral-950 text-white md:grid-cols-2 ${featured ? 'md:aspect-[3] md:min-h-[540px] lg:min-h-[620px]' : 'border border-neutral-800 md:h-[clamp(23rem,28vw,32rem)]'}`}>
    <div className={`relative aspect-[1.35] overflow-hidden md:order-2 md:aspect-auto ${fullImage ? 'bg-[#c4bfbd] [&_img]:object-contain' : 'bg-neutral-800'}`}>
      {artwork}
    </div>
    <div className="grid h-[17rem] min-w-0 grid-rows-[minmax(0,1fr)_3.5rem] gap-3 p-4 sm:p-6 md:h-full md:min-h-0 md:px-[clamp(1.5rem,4.5vw,5.5rem)] md:pt-8 md:pb-12">
      <div className="flex min-h-0 flex-col gap-3 overflow-y-auto [scrollbar-width:thin]">{children}</div>
      <div className="grid w-full max-w-[25rem] grid-cols-2 gap-2 [&>*]:min-h-0 [&>*]:px-2" aria-label="Banner actions" role="group">{actions}</div>
    </div>
  </section>;
}

export function BannerActions({ banner }: { banner: Banner }) {
  const destination = bannerLink(banner.destination, '/shop');
  const alreadyShop = destination.split(/[?#]/)[0] === '/shop';
  const secondary = alreadyShop ? { to: '/wholesale', label: 'Shop wholesale' } : { to: '/shop', label: 'Shop retail' };
  const primary = banner.cta || banner.ctaLabel || banner.ctaText || (alreadyShop ? 'Shop trunks' : 'Learn more');
  return <>
    <Link className={buttonWhite} to={destination}><span className="line-clamp-2">{primary}</span></Link>
    <Link className={secondaryBannerButton} to={secondary.to}>{secondary.label}</Link>
  </>;
}

export function CampaignBanner({ banner }: { banner: Banner }) {
  const artwork = bannerArtwork(banner) ? banner : { ...banner, desktopImage: '/catalog/comfort-skin-catalog-editorial.webp', alt: '' };
  return <BannerFrame fullImage={bannerArtwork(artwork)?.desktop.startsWith('/catalog/campaign-model-')} artwork={<BannerImage banner={artwork} />} actions={<BannerActions banner={banner} />}>
    <h2 className="mt-auto font-display text-[clamp(1.5rem,3.45vw,3rem)] leading-[1.12] font-bold tracking-[-.055em] text-balance wrap-anywhere">{banner.headline}</h2>
    {banner.body && <p className="mb-auto max-w-[40ch] leading-relaxed wrap-anywhere text-neutral-300">{banner.body}</p>}
  </BannerFrame>;
}
