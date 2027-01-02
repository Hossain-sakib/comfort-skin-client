import { choose, field, lookup, required, rows, type Field, type Resource } from './config';
import { rowId, type Row } from './model';
import type { Role } from '../../lib/api';

export interface Action {
  title: string;
  path: string;
  fields: Field[];
  method?: string;
  slugPrefix?: string;
  initial?: Row;
}

export function rowActions(resource: Resource, row: Row, role: Role): Action[] {
  const is = (...roles: Role[]) => role === 'admin' || roles.includes(role);
  const path = resource.path + '/' + rowId(row);

  if (resource.path === '/admin/orders') {
    const actions: Action[] = [];
    if (is('orders') && ['pending', 'placed', 'reserved', 'processing', 'shipped'].includes(String(row.status))) actions.push({
      title: 'Update fulfillment', path: path + '/status',
      fields: [choose('status','New status',['processing','shipped','delivered','cancelled']),field('carrier','Carrier'),field('trackingNumber','Tracking number')],
    });
    if (is('finance')) actions.push({
      title: 'Record payment or refund', path: path + '/payments',
      fields: [choose('kind','Transaction',['collect','refund'],'collect'),field('amount','Amount in BDT','amount'),required('reference','Payment reference')],
    });
    if (is('orders') && row.status === 'delivered') {
      const items = Array.isArray(row.items) ? row.items as Row[] : [];
      const ids = items.map(item => rowId(item));
      actions.push({
        title:'Return or exchange', path:path+'/returns',
        fields:[choose('kind','Action',['return','exchange'],'return'),required('reason','Reason','area'),
          rows('items','Order lines',[field('lineId','Order line ID','number',{required:true,defaultValue:ids.length === 1 ? Number(ids[0]) : ''}),required('quantity','Quantity','number'),field('restock','Restock returned unit','check')]),
          rows('replacementItems','Replacement SKUs',[lookup('variantId','Replacement','variants'),required('quantity','Quantity','number')],false)],
      });
    }
    return actions;
  }
  if (resource.path === '/admin/purchase-orders' && ['open','partial'].includes(String(row.status))) {
    return [
      { title:'Receive stock', path:path+'/receive', fields:[rows('items','Received items',[lookup('variantId','Variant','variants'),required('quantity','Received quantity','number')])]},
      { title:'Cancel purchase order',path:path+'/cancel',fields:[] },
    ];
  }
  if (resource.path === '/admin/wholesale-applications' && is('orders')) return [{
    title:'Review application',path,method:'PATCH',fields:[
      choose('status','Decision',['approved','rejected']),lookup('priceListId','Price list','wholesale-price-lists',false),field('decisionNote','Decision note','area'),
    ],
  }];
  if (resource.path === '/admin/wholesale-requests' && is('orders') && !row.orderId) return [
    {title:'Issue quote',path:path+'/quote',fields:[field('note','Quote note','area'),field('expiresAt','Expires in Dhaka','time')]},
    {title:'Convert to order',path:path+'/convert',fields:[]},
  ];
  if (resource.path === '/admin/banners') return [
    {title:'Publish or schedule',path:path+'/publish',fields:[]},
    {title:'Unpublish',path:path+'/unpublish',fields:[]},
  ];
  if (resource.path === '/admin/users') return [{
    title:'Edit account access',path,method:'PATCH',fields:[
      choose('role','Role',['admin','inventory','orders','finance','marketing','customer']),field('active','Active','check'),
    ],initial:row,
  }];
  return [];
}
