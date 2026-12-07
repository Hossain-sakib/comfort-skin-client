import { bannerLink, responsiveMedia, type Banner } from './model';
import { underlinedLink } from './styles';

export function BannerImage({ banner, hero = false }: { banner?: Banner; hero?: boolean }) {
  const mobile = banner?.mobileImage || banner?.mobileImageUrl;
  const desktop = banner?.desktopImage || banner?.desktopImageUrl || mobile;
  if (!desktop) return null;
  return <picture className={hero ? 'absolute inset-0 -z-20 max-[620px]:bottom-auto max-[620px]:h-[min(100vw,520px)]' : 'absolute inset-0 -z-20'}>
    {mobile && <source media="(max-width: 620px)" srcSet={responsiveMedia(mobile) ?? mobile} sizes="100vw" />}
    <img
      className={`block h-full w-full object-cover ${hero ? 'object-[73%_center] max-[620px]:object-top' : ''}`}
      src={desktop}
      srcSet={responsiveMedia(desktop)}
      sizes="100vw"
      fetchPriority={hero ? 'high' : undefined}
      loading={hero ? undefined : 'lazy'}
      alt={banner?.altText ?? banner?.alt ?? ''}
    />
  </picture>;
}

export function CampaignBanner({ banner }: { banner: Banner }) {
  const label = banner.cta ?? banner.ctaLabel ?? banner.ctaText;
  return <section className="relative isolate mb-6 grid min-h-[180px] items-end overflow-hidden bg-[#151515] p-[1.3rem] text-white before:absolute before:inset-0 before:-z-10 before:bg-[linear-gradient(90deg,#000b,transparent)]">
    <BannerImage banner={banner} />
    <div>
      <h2 className="font-display text-[clamp(1.7rem,5vw,4rem)] leading-tight font-extrabold tracking-[-.06em] text-balance">{banner.headline}</h2>
      {banner.body && <p className="mt-2 max-w-[65ch] leading-[1.55]">{banner.body}</p>}
      {label && <a className={underlinedLink} href={bannerLink(banner.destination, '/shop')}>{label}</a>}
    </div>
  </section>;
}
