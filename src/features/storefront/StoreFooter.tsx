import { Link } from 'react-router-dom';
import { Facebook, Mail, MessageCircle, Phone } from 'lucide-react';
import { Brand } from '../../components/Brand';
import { CookieNotice } from './StorePolicies';
import { storeEmail, storeFacebook, storePhone, storeWhatsApp } from './contactLinks';
import { contentWidth } from './styles';

function FooterNavigation({ title, label, links }: { title: string; label: string; links: { to: string; text: string }[] }) {
  return <nav aria-label={label}>
    <h2 className="mb-2 text-[.82rem] font-extrabold tracking-[.13em] uppercase">{title}</h2>
    {links.map(({ to, text }) => <Link className="block min-h-[35px] w-fit pt-[.45rem] text-sm text-[#eee] no-underline hover:underline" key={to} to={to}>{text}</Link>)}
  </nav>;
}

export function StoreFooter() {
  return <footer className="bg-[#171717] py-[clamp(2.6rem,6vw,5rem)] text-white">
    <div className={contentWidth}>
      <div className="grid grid-cols-[1.7fr_1fr_1fr] gap-8 max-[620px]:grid-cols-2 max-[620px]:gap-[1.35rem]">
        <div className="max-[620px]:col-span-full">
          <Link className="inline-flex items-center no-underline" to="/"><Brand inverse className="w-[153px] max-[880px]:w-[126px]" /></Link>
          <p className="mt-3 max-w-[35ch] leading-[1.55] text-[#d0d0d0]">Men’s trunks in single pairs and boxes of three.</p>
          <nav aria-label="Contact Comfort Skin" className="mt-3 flex flex-wrap gap-2">
            {[
              { label: 'Facebook', href: storeFacebook, Icon: Facebook },
              { label: 'Email', href: `mailto:${storeEmail}`, Icon: Mail },
              { label: 'WhatsApp', href: storeWhatsApp, Icon: MessageCircle },
              { label: 'Phone', href: `tel:${storePhone}`, Icon: Phone },
            ].map(({ label, href, Icon }) => <a key={label} href={href} aria-label={label} title={label}
              target={href.startsWith('https:') ? '_blank' : undefined} rel={href.startsWith('https:') ? 'noopener noreferrer' : undefined}
              className="grid size-11 place-items-center rounded-md border border-neutral-500 text-white hover:bg-white hover:text-neutral-950 motion-safe:transition-colors">
              <Icon size={18} aria-hidden="true" />
            </a>)}
          </nav>
        </div>
        <FooterNavigation title="Shop" label="Shop and account" links={[
          { to: '/shop', text: 'All underwear' }, { to: '/size-guide', text: 'Size guide' }, { to: '/wholesale', text: 'Wholesale' },
        ]} />
        <FooterNavigation title="Help" label="Order help" links={[
          { to: '/track', text: 'Track an order' }, { to: '/shipping', text: 'Shipping' }, { to: '/returns', text: 'Returns' }, { to: '/privacy', text: 'Privacy' }, { to: '/terms', text: 'Terms' }, { to: '/account', text: 'My account' },
        ]} />
      </div>
      <div className="mt-8 flex justify-between gap-4 border-t border-[#444] pt-4 text-[.86rem] text-[#ccc] max-[620px]:flex-wrap">
        <span>© {new Date().getFullYear()} Comfort Skin</span>
        <span>Bangladesh · BDT</span>
        <CookieNotice />
      </div>
    </div>
  </footer>;
}

