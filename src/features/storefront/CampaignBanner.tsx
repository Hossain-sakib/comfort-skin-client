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

export const secondaryBannerButton = 'inline-flex min-h-12 min-w-0 items-center justify-center rounded-md border border-neutral-500 bg-neutral-800 px-2 py-2 text-center text-sm font-semibold whitespace-nowrap text-white no-underline hover:bg-neutral-700 motion-safe:transition-colors';

export function BannerFrame({ artwork, children, actions, featured = false }: {
  artwork: ReactNode;
  children: ReactNode;
  actions: ReactNode;
  featured?: boolean;
}) {
  return <div className="@container w-full min-w-0 max-w-full"><section className={`grid w-full min-w-0 max-w-full overflow-hidden rounded-md bg-neutral-950 text-white md:grid-cols-2 ${featured ? 'md:min-h-[max(540px,33.334cqw)] lg:min-h-[max(620px,33.334cqw)]' : 'border border-neutral-800 md:min-h-[max(23rem,33.334cqw)]'}`}>
    <div className="relative aspect-[1.35] min-w-0 overflow-hidden bg-neutral-800 md:order-2 md:aspect-auto">
      {artwork}
    </div>
    <div className="grid min-h-[17rem] min-w-0 grid-rows-[minmax(0,1fr)_auto] gap-3 p-4 sm:p-6 md:min-h-0 md:px-[clamp(1.5rem,4.5vw,5.5rem)] md:pt-8 md:pb-12">
      <div className="flex min-h-0 flex-col gap-3 overflow-y-auto [scrollbar-width:thin]">{children}</div>
      <div className="flex w-full min-w-0 flex-wrap gap-2 [&>*]:max-w-full [&>*]:flex-[1_0_auto] [&>*]:px-3 [&>*]:whitespace-nowrap" aria-label="Banner actions" role="group">{actions}</div>
    </div>
  </section></div>;
}

export function BannerActions({ banner }: { banner: Banner }) {
  const destination = bannerLink(banner.destination, '/shop');
  const alreadyShop = destination.split(/[?#]/)[0] === '/shop';
  const secondary = alreadyShop ? { to: '/wholesale', label: 'Shop wholesale' } : { to: '/shop', label: 'Shop retail' };
  const label = banner.cta || banner.ctaLabel || banner.ctaText;
  const primary = label === 'Apply for a trade account' ? 'Apply for trade' : label || (alreadyShop ? 'Shop trunks' : 'Learn more');
  return <>
    <Link className={buttonWhite} to={destination} title={primary}><span className="min-w-0 truncate">{primary}</span></Link>
    <Link className={secondaryBannerButton} to={secondary.to}>{secondary.label}</Link>
  </>;
}

export function CampaignBanner({ banner }: { banner: Banner }) {
  const artwork = bannerArtwork(banner) ? banner : { ...banner, desktopImage: '/catalog/comfort-skin-catalog-editorial.webp', alt: '' };
  return <BannerFrame artwork={<BannerImage banner={artwork} />} actions={<BannerActions banner={banner} />}>
    <h2 className="mt-auto font-display text-[clamp(1.5rem,3.45vw,3rem)] leading-[1.12] font-bold tracking-[-.055em] text-balance wrap-anywhere">{banner.headline}</h2>
    {banner.body && <p className="mb-auto max-w-[40ch] leading-relaxed wrap-anywhere text-neutral-300">{banner.body}</p>}
  </BannerFrame>;
}
