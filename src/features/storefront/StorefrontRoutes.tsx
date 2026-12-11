import { lazy, Suspense } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import { Page } from '../../components/Page';
import { Preloader } from '../../components/Preloader';
import { HomePage } from './HomePage';
import { StorePolicy } from './StorePolicies';
import type { Banner } from './model';
import { underlinedLink } from './styles';

const CatalogPage = lazy(() => import('../catalog/Catalog').then((module) => ({ default: module.CatalogPage })));
const ProductPage = lazy(() => import('../catalog/Catalog').then((module) => ({ default: module.ProductPage })));
const SizeGuide = lazy(() => import('../catalog/Catalog').then((module) => ({ default: module.SizeGuide })));
const StoreInfo = lazy(() => import('../catalog/Catalog').then((module) => ({ default: module.StoreInfo })));
const CartPage = lazy(() => import('../cart/CartPage').then((module) => ({ default: module.CartPage })));
const CheckoutPage = lazy(() => import('../checkout/CheckoutPage').then((module) => ({ default: module.CheckoutPage })));
const AccountPage = lazy(() => import('../account/AccountPage').then((module) => ({ default: module.AccountPage })));
const OrderPage = lazy(() => import('../orders/OrderPages').then((module) => ({ default: module.OrderPage })));
const TrackPage = lazy(() => import('../orders/OrderPages').then((module) => ({ default: module.TrackPage })));
const WholesalePage = lazy(() => import('../wholesale/Wholesale'));

export function StorefrontRoutes({ banners }: { banners: Banner[] }) {
  return <Suspense fallback={<Preloader label="Loading page…" />}>
    <Routes>
      <Route index element={<HomePage banners={banners} />} />
      <Route path="shop" element={<CatalogPage banners={banners} />} />
      <Route path="collections/:slug" element={<CatalogPage banners={banners} />} />
      <Route path="products/:slug" element={<ProductPage banners={banners} />} />
      <Route path="size-guide" element={<SizeGuide />} />
      <Route path="cart" element={<CartPage />} />
      <Route path="checkout" element={<CheckoutPage />} />
      <Route path="orders/:reference" element={<OrderPage />} />
      <Route path="account/*" element={<AccountPage />} />
      <Route path="track" element={<TrackPage />} />
      <Route path="wholesale/*" element={<WholesalePage banners={banners.filter((banner) => banner.placement === 'wholesale')} />} />
      <Route path="privacy" element={<StorePolicy kind="privacy" />} />
      <Route path="returns" element={<StorePolicy kind="returns" />} />
      <Route path="shipping" element={<StorePolicy kind="shipping" />} />
      <Route path="terms" element={<StorePolicy kind="terms" />} />
      <Route path="help" element={<StoreInfo />} />
      <Route path="*" element={<Page title="Page unavailable"><Link className={underlinedLink} to="/shop">Browse underwear</Link></Page>} />
    </Routes>
  </Suspense>;
}
