import { boutique } from '@/data/boutique';
import type { Product } from '@/types/catalog';

const site = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
const absolute = (path: string) => new URL(path, site).toString();

export function storeJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Store',
    '@id': absolute('/#boutique'),
    name: "OUDÉ Maison D'Oriente",
    description: 'Profumeria araba a Bologna: oud, note dolci, floreali e muschiate.',
    url: site,
    image: absolute('/og.jpg'),
    logo: absolute('/brand/oude-logo.jpg'),
    hasMap: boutique.mapsUrl,
    address: { '@type': 'PostalAddress', streetAddress: 'Via Farini 26/D', postalCode: '40124', addressLocality: 'Bologna', addressCountry: 'IT' }
  };
}

export function breadcrumbJsonLd(path: { name: string; href: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: path.map(({ name, href }, index) => ({ '@type': 'ListItem', position: index + 1, name, item: absolute(href) }))
  };
}

export function productJsonLd(product: Product) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    brand: { '@type': 'Brand', name: product.brand },
    image: absolute(product.image),
    description: product.shortDescription,
    sku: product.id,
    offers: {
      '@type': 'Offer',
      url: absolute(`/products/${product.slug}`),
      priceCurrency: 'EUR',
      price: product.price,
      availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      seller: { '@id': absolute('/#boutique') }
    }
  };
}

export function faqJsonLd(entries: { title: string; body: string[] }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: entries.map(({ title, body }) => ({ '@type': 'Question', name: title, acceptedAnswer: { '@type': 'Answer', text: body.join(' ') } }))
  };
}
