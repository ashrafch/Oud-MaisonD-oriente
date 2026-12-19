'use client';

import { useEffect, useSyncExternalStore } from 'react';
import type { AdminOrder } from '@/lib/supabase/orders';

type OrdersState = { orders: AdminOrder[]; isLoading: boolean; error?: string; updatedAt?: Date };

const REFRESH_MS = 60_000;
const initial: OrdersState = { orders: [], isLoading: true };
let state = initial;
let timer: number | undefined;
let request: Promise<void> | null = null;
const listeners = new Set<() => void>();

function publish(next: Partial<OrdersState>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

export function reloadOrders(): Promise<void> {
  request ??= (async () => {
    publish({ isLoading: true });
    try {
      const response = await fetch('/api/admin/orders', { cache: 'no-store' });
      const payload = await response.json() as { orders?: AdminOrder[]; error?: string };
      if (!response.ok || !payload.orders) throw new Error(payload.error);
      publish({ orders: payload.orders, error: undefined, updatedAt: new Date() });
    } catch (error) {
      publish({ error: error instanceof Error && error.message ? error.message : 'Controlla la connessione e riprova.' });
    } finally {
      request = null;
      publish({ isLoading: false });
    }
  })();
  return request;
}

export function replaceOrder(order: AdminOrder) {
  publish({ orders: state.orders.map((entry) => (entry.id === order.id ? order : entry)) });
}

const refreshIfVisible = () => { if (document.visibilityState === 'visible') void reloadOrders(); };

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    timer = window.setInterval(refreshIfVisible, REFRESH_MS);
    document.addEventListener('visibilitychange', refreshIfVisible);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size) return;
    window.clearInterval(timer);
    document.removeEventListener('visibilitychange', refreshIfVisible);
  };
}

/** Un solo elenco ordini per menu, riepilogo, ordini e clienti: una richiesta, numeri sempre uguali. */
export function useAdminOrders(): OrdersState {
  const current = useSyncExternalStore(subscribe, () => state, () => initial);
  useEffect(() => { if (!state.updatedAt) void reloadOrders(); }, []);
  return current;
}

/** Soldi davvero incassati: esclude ordini non pagati, annullati e rimborsati. */
export const isCollected = (order: AdminOrder) =>
  order.paymentStatus === 'paid' && order.status !== 'cancelled' && order.status !== 'refunded';
