import { Link, useSearchParams } from 'react-router-dom';
import { Failure, Page } from '../../components/Page';
import { Preloader } from '../../components/Preloader';
import { useResource, type Product } from '../storefront/model';
import { buttonPrimary, copy, underlinedLink } from '../storefront/styles';
import { WaistSizeChart } from './WaistSizeChart';

export function SizeGuide() {
  const [search] = useSearchParams();
  const slug = search.get('product');
  const result = useResource<Product>(slug ? `/products/${encodeURIComponent(slug)}` : undefined);
  const product = result.data;
  const guidance = product?.sizeGuide?.trim();
  return <Page title="Size guide" summary={product?.name}>
    <div className={copy}>
      {slug && !product && (result.error
        ? <Failure message={result.error} retry={result.retry} />
        : <Preloader inline label="Loading size guidance…" />)}
      {!slug && <>
        <h2 className="font-display text-2xl font-bold tracking-[-.035em]">Measure your waist</h2>
        <p lang="bn">কোমরের মাপ নিতে ফিতা সোজা রাখুন। বেশি টানবেন না।</p>
        <p lang="bn">পণ্যের পাতায় সাইজ চার্ট দেখে মাপ মিলিয়ে নিন। সব ব্র্যান্ড বা ডিজাইনের মাপ এক রকম হয় না।</p>
      </>}
      {guidance && <p className="whitespace-pre-wrap">{guidance}</p>}
      {(!slug || product?.slug === 'boxer') && !guidance && <WaistSizeChart />}
      <div><Link className={buttonPrimary} to={product ? `/products/${encodeURIComponent(product.slug)}` : '/shop'}>
        {product ? 'Back to product' : 'Shop underwear'}
      </Link></div>
    </div>
  </Page>;
}

export function StoreInfo() {
  return <Page title="Delivery and returns">
    <section className={copy}>
      <h2 className="font-display text-xl font-bold">Delivery in Bangladesh</h2>
      <p lang="bn">অর্ডার করার সময় জেলা আর পুরো ঠিকানা লিখুন। পার্সেল কোথায় আছে দেখতে অর্ডার নম্বর ও ট্র্যাকিংয়ের তথ্য রেখে দিন।</p>
      <p><Link className={underlinedLink} to="/track">Track an order</Link></p>
      <h2 className="font-display text-xl font-bold">Returns and exchanges</h2>
      <p lang="bn">ফেরত পাঠানোর আগে নিয়ম দেখে নিন। স্বাস্থ্যবিধির কারণে খোলা বা পরা অন্তর্বাস ফেরত নেওয়ার ক্ষেত্রে কিছু সীমাবদ্ধতা আছে। ভুল বা নষ্ট পণ্য পেলে প্যাকেট আর অর্ডার নম্বর রেখে দিন।</p>
      <p lang="bn">ডেলিভারি বা ফেরত নিয়ে সহায়তার জন্য ইমেইল করুন <a className="underline" href="mailto:shop@comfortskinbd.com">shop@comfortskinbd.com</a>.</p>
    </section>
  </Page>;
}
