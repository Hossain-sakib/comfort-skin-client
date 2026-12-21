import { Link } from 'react-router-dom';
import { Facebook, Mail, MessageCircle, Phone } from 'lucide-react';
import { Brand } from '../../components/Brand';
import { CookieNotice } from './StorePolicies';
import { storeAddress, storeEmail, storeFacebook, storePhone, storePhoneDisplay, storeWhatsApp } from './contactLinks';
import { contentWidth } from './styles';

function FooterNavigation({ title, label, links }: { title: string; label: string; links: { to: string; text: string }[] }) {
  return <nav aria-label={label}>
    <h2 className="mb-2 text-[.82rem] font-extrabold tracking-[.13em] uppercase">{title}</h2>
    {links.map(({ to, text }) => <Link className="block min-h-[35px] w-fit pt-[.45rem] text-sm text-[#eee] no-underline hover:underline" key={to} to={to}>{text}</Link>)}
  </nav>;
}

export function StoreFooter() {
  return <footer className="bg-black py-5 text-white sm:py-6">
    <div className={contentWidth}>
      <div className="grid grid-cols-2 items-start gap-x-5 gap-y-4 lg:grid-cols-4 lg:gap-x-8">
        <div className="col-span-2 min-w-0 max-sm:border-b max-sm:border-white/15 max-sm:pb-4 sm:col-span-1">
          <Link className="inline-flex items-center no-underline" to="/"><Brand inverse className="w-[153px] max-[880px]:w-[126px]" /></Link>
          <p lang="bn" className="mt-2 max-w-[35ch] text-sm leading-relaxed text-[#d0d0d0]">প্রতিদিনের পোশাক। খুচরা ও পাইকারি দুটোই পাবেন।</p>
        </div>
        <FooterNavigation title="Shop" label="Shop and account" links={[
          { to: '/shop', text: 'All products' }, { to: '/size-guide', text: 'Size guide' }, { to: '/wholesale', text: 'Wholesale' },
        ]} />
        <FooterNavigation title="Help" label="Order help" links={[
          { to: '/track', text: 'Track an order' }, { to: '/shipping', text: 'Shipping' }, { to: '/account', text: 'My account' },
        ]} />
        <div className="col-span-2 min-w-0 max-sm:border-t max-sm:border-white/15 max-sm:pt-4 sm:col-span-1">
          <h2 className="mb-2 text-[.82rem] font-extrabold tracking-[.13em] uppercase">Contact</h2>
          <address className="grid max-w-[38ch] gap-1 text-sm leading-relaxed text-neutral-300 not-italic">
            <span>{storeAddress}</span>
            <a className="w-fit hover:underline" href={`tel:${storePhone}`}>{storePhoneDisplay}</a>
          </address>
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
      </div>
      <div className="mt-4 grid grid-cols-2 items-center gap-x-5 gap-y-2 border-t border-[#444] pt-3 lg:grid-cols-3 text-[.82rem] text-[#ccc]">
        <span className="max-sm:col-span-2">© {new Date().getFullYear()} Comfort Skin</span>
        <span className="justify-self-end max-sm:col-span-2 max-sm:justify-self-start lg:justify-self-center">Bangladesh · BDT</span>
        <nav className="col-span-2 flex flex-wrap items-center gap-x-4 gap-y-2 lg:col-span-1 lg:justify-self-end" aria-label="Store policies">
          <Link className="hover:underline" to="/returns">Returns</Link>
          <Link className="hover:underline" to="/privacy">Privacy</Link>
          <Link className="hover:underline" to="/terms">Terms</Link>
          <CookieNotice />
        </nav>
      </div>
    </div>
  </footer>;
}

