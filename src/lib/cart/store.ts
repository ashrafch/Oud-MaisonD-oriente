import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Product } from '@/types/catalog';
import type { Coupon } from '@/lib/supabase/coupons';

export type CartItem = { productId: string; quantity: number };
export type ToastMessage = { id: string; title: string; description?: string; tone?: 'success' | 'info' | 'warning'; link?: { label: string; href: string } };
export type DeliveryMethod = 'shipping' | 'pickup';
export type CustomerDraft = {
  deliveryMethod?: DeliveryMethod;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  zip: string;
  notes?: string;
};
export type Order = {
  id: string;
  items: CartItem[];
  customer: CustomerDraft;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  status: 'new' | 'paid' | 'preparing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';
  createdAt: string;
};

type CartState = {
  items: CartItem[];
  catalogProducts: Product[];
  wishlist: string[];
  recentlyViewed: string[];
  couponCode: string;
  isCartDrawerOpen: boolean;
  toast?: ToastMessage;
  addItem: (productId: string, product?: Product, quantity?: number) => void;
  syncProducts: (products: Product[]) => void;
  setQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  openCartDrawer: () => void;
  closeCartDrawer: () => void;
  toggleWishlist: (productId: string) => void;
  addRecentlyViewed: (productId: string) => void;
  setCouponCode: (code: string) => void;
  notify: (message: Omit<ToastMessage, 'id'>) => void;
  dismissToast: () => void;
};

export const formatPrice = (value: number) => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(value);

export function mergeProducts(...productSets: Product[][]): Product[] {
  const products = new Map<string, Product>();
  productSets.flat().forEach((product) => {
    if (!products.has(product.id)) products.set(product.id, product);
  });
  return [...products.values()];
}

function stockLimit(products: Product[], productId: string) {
  return Math.min(99, products.find((product) => product.id === productId)?.stock ?? 99);
}

export type ShippingConfig = { baseCost: number; freeThreshold: number };

export const calculateCart = (items: CartItem[], products: Product[], couponCode = '', coupons?: Coupon[], shippingConfig?: ShippingConfig, delivery: DeliveryMethod = 'shipping') => {
  const subtotal = items.reduce((sum, item) => {
    const product = products.find((entry) => entry.id === item.productId);
    return sum + (product ? product.price * item.quantity : 0);
  }, 0);
  const normalizedCoupon = couponCode.trim().toUpperCase();
  const coupon = (coupons ?? []).find((entry) => entry.active && entry.code.toUpperCase() === normalizedCoupon);
  const discount = coupon?.type === 'percent' ? subtotal * (coupon.value / 100) : coupon?.type === 'fixed' ? coupon.value : 0;
  const cfg = shippingConfig ?? { baseCost: 6.9, freeThreshold: 79 };
  const isFreeByThreshold = cfg.freeThreshold > 0 && subtotal - discount >= cfg.freeThreshold;
  const shipping = subtotal === 0 || isFreeByThreshold || delivery === 'pickup' ? 0 : cfg.baseCost;
  return { subtotal, discount, shipping, total: Math.max(0, subtotal - discount + shipping) };
};

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      catalogProducts: [],
      wishlist: [],
      recentlyViewed: [],
      couponCode: '',
      isCartDrawerOpen: false,
      addItem: (productId, product, quantity = 1) => set((state) => {
        const existing = state.items.find((item) => item.productId === productId);
        const limit = stockLimit(product ? [product] : state.catalogProducts, productId);
        if ((existing?.quantity ?? 0) >= limit) {
          return { toast: { id: crypto.randomUUID(), title: limit ? `Ne abbiamo solo ${limit}` : 'Prodotto esaurito', description: product?.name, tone: 'warning' } };
        }
        const items = existing
          ? state.items.map((item) => item.productId === productId ? { ...item, quantity: Math.min(item.quantity + quantity, limit) } : item)
          : [...state.items, { productId, quantity: Math.min(quantity, limit) }];
        return {
          items,
          catalogProducts: product ? mergeProducts([product], state.catalogProducts) : state.catalogProducts,
          isCartDrawerOpen: true
        };
      }),
      syncProducts: (products) => set((state) => ({
        catalogProducts: mergeProducts(products, state.catalogProducts)
      })),
      setQuantity: (productId, quantity) => set((state) => ({
        items: quantity <= 0
          ? state.items.filter((item) => item.productId !== productId)
          : state.items.map((item) => item.productId === productId ? { ...item, quantity: Math.min(quantity, stockLimit(state.catalogProducts, productId)) } : item)
      })),
      removeItem: (productId) => set((state) => ({
        items: state.items.filter((item) => item.productId !== productId)
      })),
      clearCart: () => set({ items: [], couponCode: '' }),
      openCartDrawer: () => set({ isCartDrawerOpen: true }),
      closeCartDrawer: () => set({ isCartDrawerOpen: false }),
      addRecentlyViewed: (productId) => set((state) => ({
        recentlyViewed: [productId, ...state.recentlyViewed.filter((item) => item !== productId)].slice(0, 8)
      })),
      toggleWishlist: (productId) => set((state) => {
        const wishlist = state.wishlist.includes(productId)
          ? state.wishlist.filter((item) => item !== productId)
          : [...state.wishlist, productId];
        return {
          wishlist,
          toast: {
            id: crypto.randomUUID(),
            title: wishlist.includes(productId) ? 'Salvato nei preferiti' : 'Rimosso dai preferiti',
            tone: 'success',
            link: wishlist.includes(productId) ? { label: 'Vedi i preferiti', href: '/wishlist' } : undefined
          }
        };
      }),
      setCouponCode: (couponCode) => set({ couponCode }),
      notify: (message) => set({ toast: { ...message, id: crypto.randomUUID() } }),
      dismissToast: () => set({ toast: undefined })
    }),
    { name: 'oude-commerce-store', partialize: (state) => ({ items: state.items, catalogProducts: state.catalogProducts, wishlist: state.wishlist, couponCode: state.couponCode, recentlyViewed: state.recentlyViewed }) }
  )
);
