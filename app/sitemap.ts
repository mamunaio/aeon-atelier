import type { MetadataRoute } from 'next'
import { PRODUCTS } from '../data/products'
import { SUPPORTED_REGIONS } from '../data/regions'

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://taiomei.com'

const STATIC_ROUTES = [
  '',
  '/shop',
  '/collections',
  '/lookbook',
  '/customize',
  '/events',
  '/survey',
  '/contact',
  '/about',
  '/delivery',
  '/returns',
  '/faq',
  '/privacy',
  '/terms',
  '/track',
]

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()
  const entries: MetadataRoute.Sitemap = []

  for (const region of SUPPORTED_REGIONS) {
    for (const route of STATIC_ROUTES) {
      entries.push({
        url: `${BASE_URL}/${region}${route}`,
        lastModified: now,
        changeFrequency: route === '' || route === '/shop' ? 'daily' : 'weekly',
        priority: route === '' ? 1.0 : route === '/shop' || route === '/collections' ? 0.9 : 0.7,
      })
    }
  }

  for (const p of PRODUCTS) {
    entries.push({
      url: `${BASE_URL}/en/product/${p.slug}`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    })
  }

  return entries
}
