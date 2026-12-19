import { z } from 'zod';

const base = {
  fullName: z.string().trim().min(2).max(200),
  email: z.string().trim().email(),
  phone: z.string().trim().min(5).max(40),
  notes: z.string().max(2000).optional()
};

/** Con il ritiro in boutique l'indirizzo non serve e non si chiede. */
export const checkoutCustomerSchema = z.discriminatedUnion('deliveryMethod', [
  z.object({ ...base, deliveryMethod: z.literal('shipping'), address: z.string().trim().min(3).max(300), city: z.string().trim().min(2).max(150), zip: z.string().trim().min(3).max(20) }),
  z.object({ ...base, deliveryMethod: z.literal('pickup'), address: z.string().max(300).default(''), city: z.string().max(150).default(''), zip: z.string().max(20).default('') })
]);
