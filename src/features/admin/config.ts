import type { Role } from '../../lib/api';

export interface Field {
  key: string;
  label: string;
  kind?: 'number' | 'amount' | 'area' | 'textList' | 'check' | 'select' | 'lookup' | 'array' | 'many' | 'time' | 'image' | 'email' | 'password' | 'url' | 'color';
  required?: boolean;
  options?: readonly string[];
  resource?: string;
  fields?: Field[];
  defaultValue?: unknown;
  nullable?: boolean;
}

export interface Resource {
  title: string;
  group: string;
  path: string;
  columns: string[];
  roles: Role[];
  fields?: Field[];
  writers?: Role[];
}

const i = ['admin', 'inventory'] satisfies Role[];
const o = ['admin', 'orders'] satisfies Role[];
const m = ['admin', 'marketing'] satisfies Role[];
const f = ['admin', 'finance'] satisfies Role[];
const catalog = ['admin', 'inventory', 'marketing'] satisfies Role[];
const commerce = ['admin', 'orders', 'finance'] satisfies Role[];
const stock = ['admin', 'inventory', 'orders'] satisfies Role[];

export const field = (key: string, label: string, kind?: Field['kind'], extra?: Partial<Field>): Field => ({ key, label, kind, ...extra });
export const required = (key: string, label: string, kind?: Field['kind']): Field => field(key, label, kind, { required: true });
export const lookup = (key: string, label: string, resource: string, required = true): Field => field(key, label, 'lookup', { resource, required });
export const many = (key: string, label: string, resource: string): Field => field(key, label, 'many', { resource });
export const rows = (key: string, label: string, fields: Field[], required = true): Field => field(key, label, 'array', { fields, required });
export const choose = (key: string, label: string, options: string[], defaultValue?: string): Field => field(key, label, 'select', { options, required: true, defaultValue });
const active = field('active', 'Active', 'check', { defaultValue: true });
const named = [required('name', 'Name'), required('slug', 'URL slug'), field('description', 'Description', 'area'), active];
const time = (key: string, label: string) => field(key, label, 'time', { nullable: true });

export const resources: Record<string, Resource> = {
  orders: { title: 'Orders', group: 'Orders and customers', path: '/admin/orders', columns: ['code','channel','status','paymentStatus','total','createdAt'], roles: commerce },
  customers: { title: 'Customers', group: 'Orders and customers', path: '/admin/customers', columns: ['name','phone','email','orderCount','orderTotal','lastOrderAt'], roles: o },
  inventory: { title: 'Inventory', group: 'Stock and purchasing', path: '/admin/inventory', columns: ['sku','location','onHand','reserved','available'], roles: stock },
  'low-stock': { title: 'Low stock', group: 'Stock and purchasing', path: '/admin/low-stock', columns: ['sku','location','available','lowStockThreshold'], roles: stock },
  'stock-movements': { title: 'Stock ledger', group: 'Stock and purchasing', path: '/admin/stock-movements', columns: ['sku','location','reason','onHandDelta','reservedDelta','onHandAfter','reservedAfter','createdAt'], roles: i },
  'purchase-orders': { title: 'Purchase orders', group: 'Stock and purchasing', path: '/admin/purchase-orders', columns: ['id','supplier','location','status','createdAt'], roles: i, fields: [
    lookup('supplierId','Supplier','suppliers'), lookup('locationId','Receiving location','locations'), field('note','Note','area'),
    rows('items','Purchase items',[lookup('variantId','Variant','variants'),required('quantity','Quantity','number'),required('unitCost','Unit cost in BDT','amount')]),
  ] },
  suppliers: { title: 'Suppliers', group: 'Stock and purchasing', path: '/admin/suppliers', columns: ['name','contactName','email','phone','active'], roles: i, fields: [
    required('name','Supplier name'),field('contactName','Contact name'),field('email','Email','email'),field('phone','Phone'),field('notes','Notes','area'),active,
  ] },
  locations: { title: 'Locations', group: 'Stock and purchasing', path: '/admin/locations', columns: ['code','name','lowStockThreshold','active'], roles: i, fields: [
    required('code','Location code'),required('name','Location name'),field('lowStockThreshold','Low-stock threshold','number'),active,
  ] },
  products: { title: 'Products', group: 'Catalog', path: '/admin/products', columns: ['name','storefrontStatus','featured'], roles: catalog, fields: [
    required('name','Name'),required('slug','URL slug'),lookup('categoryId','Category','categories'),many('collectionIds','Collections','collections'),
    field('productType','Product type'),field('description','Product description','area'),field('highlights','Highlights (one per line)','area'),field('fabric','Fabric'),field('fitNotes','Fit notes','area'),field('care','Care instructions','area'),field('sizeGuide','Size guide','area'),
    rows('images','Product gallery',[field('src','Image','image',{required:true}),field('alt','Image description (optional)'),choose('kind','Photo type',['product','packaging'],'product'),field('color','Single matching colour (optional)'),field('colors','Group photo colours','textList'),field('brand','Brand')],false),
    field('featured','Featured','check'),field('demo','Demo product','check'),field('active','Publish on storefront','check'),
  ] },
  variants: { title: 'Variants', group: 'Catalog', path: '/admin/variants', columns: ['sku','color','size','price','active'], roles: catalog, writers: i, fields: [
    lookup('productId','Product','products'),required('sku','SKU'),field('brand','Brand'),required('color','Colour'),field('swatchBody','Main colour','color',{nullable:true}),field('swatchBand','Waistband colour','color',{nullable:true}),required('size','Size'),required('price','Price in BDT','amount'),active,
  ] },
  categories: { title: 'Categories', group: 'Catalog', path: '/admin/categories', columns: ['name','slug','active'], roles: catalog, fields: named },
  collections: { title: 'Collections', group: 'Catalog', path: '/admin/collections', columns: ['name','slug','active'], roles: catalog, fields: named },
  'shipping-methods': { title: 'Shipping methods', group: 'Settings', path: '/admin/shipping-methods', columns: [], roles: ['admin'] },
  'payment-methods': { title: 'Payment methods', group: 'Settings', path: '/admin/payment-methods', columns: [], roles: ['admin'] },
  'wholesale-contact': { title: 'Wholesale contact', group: 'Wholesale', path: '/admin/wholesale-contact', columns: [], roles: ['admin'] },
  'wholesale-applications': { title: 'Buyer applications', group: 'Wholesale', path: '/admin/wholesale-applications', columns: ['businessName','contactName','email','phone','status','createdAt'], roles: commerce },
  'wholesale-price-lists': { title: 'Price lists', group: 'Wholesale', path: '/admin/wholesale-price-lists', columns: ['name','minimumQuantity','active'], roles: o, fields: [
    required('name','Price list name'),required('minimumQuantity','Minimum order quantity','number'),active,
    rows('prices','Quantity breaks',[lookup('variantId','SKU','variants'),required('minimumQuantity','Minimum quantity','number'),required('unitPrice','Unit price in BDT','amount')]),
  ] },
  'wholesale-requests': { title: 'Quotes and requests', group: 'Wholesale', path: '/admin/wholesale-requests', columns: ['id','userId','status','quoteExpiresAt','orderId','createdAt'], roles: commerce },
  banners: { title: 'Banners & promotions', group: 'Store content', path: '/admin/banners', columns: ['headline','placement','effectiveStatus','priority','startsAt','endsAt'], roles: m, fields: [
    choose('placement','Placement',['hero','announcement','collection','wholesale'],'hero'),field('collectionId','Collection','lookup',{resource:'collections',nullable:true}),
    required('headline','Headline'),field('body','Body','area'),field('cta','Button label'),field('destination','Button destination'),
    field('desktopImage','Desktop artwork','image'),field('mobileImage','Mobile artwork','image'),field('alt','Image alt text'),
    time('startsAt','Starts at'),time('endsAt','Ends at'),field('priority','Display priority','number',{defaultValue:0}),
  ] },
  discounts: { title: 'Discounts', group: 'Store content', path: '/admin/discounts', columns: ['code','kind','value','redemptionLimit','startsAt','endsAt','active'], roles: m, fields: [
    required('code','Discount code'),choose('kind','Discount type',['percent','fixed','free_shipping'],'percent'),
    field('value','Value in percent or paisa (leave blank for free shipping)','number',{defaultValue:0}),field('redemptionLimit','Redemption limit','number',{nullable:true}),
    time('startsAt','Starts at'),time('endsAt','Ends at'),many('productIds','Eligible products','products'),many('collectionIds','Eligible collections','collections'),active,
  ] },
  media: { title: 'Media library', group: 'Catalog', path: '/admin/media', columns: ['originalName','src','mimeType','createdAt'], roles: catalog },
  sales: { title:'Sales report', group:'Reports', path:'/admin/reports/sales', columns:[],roles:commerce },
  'inventory-report': { title:'Inventory report', group:'Reports',path:'/admin/reports/inventory',columns:[],roles:i },
  'wholesale-report': { title:'Wholesale report',group:'Reports',path:'/admin/reports/wholesale',columns:[],roles:commerce },
  receivables: { title:'Receivables',group:'Reports',path:'/admin/reports/receivables',columns:[],roles:f },
  users: { title: 'Staff and account access', group: 'Settings', path: '/admin/users', columns: ['name','email','phone','role','active'], roles: ['admin'], fields: [
    required('name','Staff name'), required('email','Email address','email'),
    required('password','Initial password','password'),
    choose('role','Role',['orders','inventory','finance','marketing','admin'],'orders'),
  ] },
  audit: { title: 'Edit history', group: 'Settings', path: '/admin/audit', columns: ['action','entity','entityId','actor','createdAt'], roles: ['admin'] },
};

export const adjustFields = [
  lookup('variantId','Variant','variants'),lookup('locationId','Location','locations'),
  required('delta','Quantity change (negative to remove)','number'),required('reason','Reason','area'),
];


export const titleCase = (value: string) => value.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]/g, ' ').replace(/^./, c => c.toUpperCase());
