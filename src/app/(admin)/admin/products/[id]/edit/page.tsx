import { redirect } from 'next/navigation';

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  redirect(`/admin/products?modifica=${encodeURIComponent((await params).id)}`);
}
