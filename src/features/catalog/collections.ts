import type { Collection, Product } from '../storefront/model';

export function collectionMatches(value: string | Collection | undefined, slug: string, collection?: Collection) {
  if (!value) return false;
  return typeof value === 'string' ? value === slug || value === collection?.name : value.slug === slug || value.id === collection?.id;
}

export function inCollection(product: Product, collection: Collection) {
  return product.collections?.some((entry) => collectionMatches(entry, collection.slug, collection)) || collectionMatches(product.category, collection.slug, collection);
}
