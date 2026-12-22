import type { Product } from '@/types/catalog';
import { discountedPrice } from '@/lib/admin/discount';
import { createSupabaseServiceClient } from './server';
import { validateImageBytes } from '@/lib/security/image-validation';

type SupabaseServiceClient = any;

function toDbProduct(product: Product) {
  const dbProduct = {
    slug: product.slug,
    name: product.name,
    brand: product.brand,
    status: product.status === 'hidden' ? 'hidden' : product.stock > 0 ? 'published' : 'sold_out',
    price: product.price,
    compare_at_price: product.compareAtPrice ?? null,
    stock: product.stock,
    short_description: product.shortDescription,
    top_notes: product.notes.top,
    heart_notes: product.notes.heart,
    base_notes: product.notes.base,
    intensity: product.intensity,
    longevity: product.duration,
    gender: product.gender,
    tags: product.tags,
    seo_title: product.seoTitle ?? product.name,
    seo_description: product.seoDescription ?? product.shortDescription,
    is_featured: product.tags.includes('featured'),
    is_bestseller: product.tags.includes('bestseller'),
    is_new: product.tags.includes('nuovo'),
    is_gift_idea: product.tags.includes('gift'),
    updated_at: new Date().toISOString()
  };
  return Object.fromEntries(Object.entries(dbProduct).filter(([, value]) => value !== undefined));
}

export async function upsertAdminProduct(product: Product) {
  const supabase = createSupabaseServiceClient() as SupabaseServiceClient;
  if (!supabase) throw new Error('Supabase service client non configurato');

  const isExisting = /^[0-9a-f-]{36}$/i.test(product.id);
  const table = supabase.from('products');
  const { data, error } = await (isExisting
    ? table.update(toDbProduct(product)).eq('id', product.id)
    : table.insert(toDbProduct(product))
  ).select('id').single();
  if (error?.code === '23505') throw new Error('Esiste già un prodotto con questo indirizzo web: cambia il nome o l’indirizzo');
  if (error) throw error;

  const productId = data.id as string;

  const slugs = [...new Set([product.category, ...product.categories])];
  const { data: categories, error: categoryError } = await supabase.from('categories').select('id, slug').in('slug', slugs);
  if (categoryError) throw categoryError;
  // Si sostituiscono i legami solo se ne abbiamo di nuovi: un prodotto senza categorie sparirebbe dal menu.
  if (categories?.length) {
    const { error: deleteError } = await supabase.from('product_categories').delete().eq('product_id', productId);
    if (deleteError) throw deleteError;
    const { error: insertError } = await supabase.from('product_categories')
      .insert(categories.map((category: { id: string }) => ({ product_id: productId, category_id: category.id })));
    if (insertError) throw insertError;
  }

  // Skip base64 data URLs — they cannot be stored reliably in Supabase and break storefront rendering
  const imageUrl = product.image && !product.image.startsWith('data:') ? product.image : null;
  if (imageUrl) {
    const { error: imgDeleteError } = await supabase.from('product_images').delete().eq('product_id', productId);
    if (imgDeleteError) console.error('[upsertAdminProduct] product_images delete failed:', imgDeleteError.message);

    const { error: imgInsertError } = await supabase.from('product_images').insert({
      product_id: productId,
      url: imageUrl,
      alt: product.name,
      sort_order: 0
    });
    if (imgInsertError) console.error('[upsertAdminProduct] product_images insert failed:', imgInsertError.message);
  }

  return productId;
}

export async function setAdminProductVisibility(productId: string, visible: boolean) {
  const supabase = createSupabaseServiceClient() as SupabaseServiceClient;
  if (!supabase) throw new Error('Supabase service client non configurato');
  const { data, error } = await supabase.from('products').select('stock').eq('id', productId).single();
  if (error) throw error;
  const status = !visible ? 'hidden' : data.stock > 0 ? 'published' : 'sold_out';
  const { error: saveError } = await supabase.from('products').update({ status, updated_at: new Date().toISOString() }).eq('id', productId);
  if (saveError) throw saveError;
}

export async function setAdminProductsDiscount(productIds: string[], percent: number) {
  const supabase = createSupabaseServiceClient() as SupabaseServiceClient;
  if (!supabase) throw new Error('Supabase service client non configurato');
  const { data, error } = await supabase.from('products').select('id, price, compare_at_price').in('id', productIds);
  if (error) throw error;
  const saved = await Promise.all((data as { id: string; price: number | string; compare_at_price: number | string | null }[]).map((row) => {
    const next = discountedPrice(Number(row.price), row.compare_at_price === null ? null : Number(row.compare_at_price), percent);
    return supabase.from('products').update({ price: next.price, compare_at_price: next.compareAt, updated_at: new Date().toISOString() }).eq('id', row.id);
  }));
  const failed = saved.filter((result: { error: unknown }) => result.error).length;
  if (failed) throw new Error(`${failed} prodotti non aggiornati: ripeti l’operazione`);
}

export async function softDeleteAdminProduct(productId: string) {
  const supabase = createSupabaseServiceClient() as SupabaseServiceClient;
  if (!supabase) throw new Error('Supabase service client non configurato');
  const { error } = await supabase
    .from('products')
    .update({ deleted_at: new Date().toISOString(), status: 'hidden' })
    .eq('id', productId);
  if (error) throw error;
}

export async function updateAdminProductStock(productId: string, stock: number, note = 'Aggiornamento da pannello inventario') {
  const supabase = createSupabaseServiceClient() as SupabaseServiceClient;
  if (!supabase) throw new Error('Supabase service client non configurato');

  const { error } = await supabase.rpc('set_admin_product_stock', { p_product_id: productId, p_stock: stock, p_note: note });
  if (error) throw error;
}

export async function uploadProductImage(file: File) {
  const extensions: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
  const extension = extensions[file.type];
  if (!extension || file.size === 0 || file.size > 5 * 1024 * 1024) {
    throw new Error('Usa immagini JPEG, PNG o WebP fino a 5 MB');
  }
  const supabase = createSupabaseServiceClient() as SupabaseServiceClient;
  if (!supabase) throw new Error('Supabase service client non configurato');
  const bucket = process.env.SUPABASE_STORAGE_BUCKET ?? 'product-images';
  const path = `products/${crypto.randomUUID()}.${extension}`;
  const bytes = await file.arrayBuffer();
  if (!validateImageBytes(new Uint8Array(bytes), file.type)) {
    throw new Error('Il contenuto del file non corrisponde al formato immagine');
  }
  const { error } = await supabase.storage.from(bucket).upload(path, bytes, {
    contentType: file.type || 'image/jpeg',
    upsert: false
  });
  if (error) throw error;
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}
