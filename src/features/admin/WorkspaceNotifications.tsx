import { CloseButton } from '../../components/CloseButton';
import { useRef } from 'react';
import { Bell } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { useResource } from '../storefront/model';
import { AdminButton } from './ui';

type AttentionCounts = {
  openOrders?: number;
  openPurchaseOrders?: number;
};

export function WorkspaceNotifications({ counts }: { counts: ReturnType<typeof useResource<AttentionCounts>> }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const entries = [
    { count: counts.data?.openOrders ?? 0, label: 'open customer orders', to: '/admin/orders' },
    { count: counts.data?.openPurchaseOrders ?? 0, label: 'open purchase orders', to: '/admin/purchase-orders' },
  ].filter(({ count }) => count > 0);

  return <>
    <AdminButton size="icon" aria-label="Notifications" onClick={() => {
      dialog.current?.showModal();
      counts.retry();
    }}>
      <Bell size={17} aria-hidden="true" />
      {entries.length > 0 && <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />}
    </AdminButton>
    <dialog ref={dialog} aria-labelledby="workspace-notifications" className="interface-drawer interface-drawer--modal max-w-md">
      <div className="interface-drawer-heading">
        <h2 id="workspace-notifications" className="text-lg font-bold">Notifications</h2>
        <CloseButton label="Close notifications" onClose={() => dialog.current?.close()} />
      </div>
      <div className="mt-3 grid gap-2 text-sm">
        {counts.error ? <p role="alert">Unable to load notifications. Close and reopen to retry.</p>
          : !counts.data ? <p role="status">Checking for updates…</p>
          : entries.length ? entries.map(({ count, label, to }) =>
            <Link key={to} to={to} onClick={() => dialog.current?.close()} className="rounded-md border border-neutral-200 p-3 font-medium hover:bg-neutral-100">
              {count} {count === 1 ? label.slice(0, -1) : label}
            </Link>)
          : <p>No open orders need attention.</p>}
      </div>
    </dialog>
  </>;
}
