import { Suspense } from 'react';
import { OrdersClient } from '@/components/admin/orders-client';

export default function OrdersPage() {
  return <Suspense><OrdersClient /></Suspense>;
}
