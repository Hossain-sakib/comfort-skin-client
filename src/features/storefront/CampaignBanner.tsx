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

export function CampaignBanner({ banner }: { banner: Banner }) {
  const label = banner.cta || banner.ctaLabel || banner.ctaText;
  const artwork = bannerArtwork(banner);
  const portrait = artwork?.desktop.startsWith('/catalog/campaign-model-');
  return <section className={`relative isolate grid min-h-[clamp(225px,27vw,380px)] content-center overflow-hidden rounded-md bg-[#1e1e1e] text-white ${portrait ? 'md:min-h-[clamp(22rem,26vw,38rem)] md:grid-cols-2 md:content-stretch' : ''}`}>
    {artwork && <div className={portrait
      ? 'relative aspect-[1.55] overflow-hidden md:order-2 md:aspect-auto [&_img]:object-[center_72%]'
      : 'absolute inset-0 -z-10 after:absolute after:inset-0 after:bg-linear-to-tr after:from-black/90 after:via-black/55 after:to-black/15'}>
      <BannerImage banner={banner} />
    </div>}
    <div className="grid min-w-0 max-w-[42rem] content-center justify-items-start p-[clamp(1.25rem,4.8vw,4.5rem)] pb-[max(3.5rem,4.8vw)]">
      <h2 className="font-display text-[clamp(1.5rem,3.45vw,3rem)] leading-[1.12] font-[700] tracking-[-.055em] text-balance wrap-anywhere">{banner.headline}</h2>
      {banner.body && <p className="mt-3 max-w-[40ch] leading-relaxed wrap-anywhere text-white/90">{banner.body}</p>}
      {label && <Link className={`${buttonWhite} mt-5`} to={bannerLink(banner.destination, '/shop')}>{label}</Link>}
    </div>
  </section>;
}
