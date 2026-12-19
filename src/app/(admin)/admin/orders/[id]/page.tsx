import { redirect } from 'next/navigation';

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  redirect(`/admin/orders?ordine=${encodeURIComponent((await params).id)}`);
}
