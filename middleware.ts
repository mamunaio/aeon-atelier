import { NextResponse, type NextRequest } from 'next/server'
import {
  countryToRegion,
  extractRegionFromPath,
  isRegionCode,
  type RegionCode,
} from './data/regions'

function detectRegionFromRequest(req: NextRequest): RegionCode {
  // 1. Query override for easy local testing (e.g. ?geo=bd or ?geo=sg)
  const geoParam = req.nextUrl.searchParams.get('geo')?.toLowerCase()
  if (geoParam && isRegionCode(geoParam)) {
    return geoParam
  }

  // 2. Existing region cookie
  const cookieRegion = req.cookies.get('taiomei_region')?.value?.toLowerCase()
  if (cookieRegion && isRegionCode(cookieRegion)) {
    return cookieRegion
  }

  // 3. Edge / Proxy Geo-IP headers (Cloudflare, Vercel, Hostinger/Nginx)
  const ipCountry =
    req.headers.get('cf-ipcountry') ||
    req.headers.get('x-vercel-ip-country') ||
    req.headers.get('x-country-code') ||
    req.headers.get('x-geo-country')

  if (ipCountry && ipCountry !== 'XX' && ipCountry !== 'T1') {
    return countryToRegion(ipCountry)
  }

  // 4. Accept-Language fallback (e.g. bn -> bd, zh -> cn, ms -> my, fr/de/it/es -> eu)
  const lang = (req.headers.get('accept-language') || '').toLowerCase()
  if (lang.includes('bn')) return 'bd'
  if (lang.includes('zh')) return 'cn'
  if (lang.includes('ms')) return 'my'
  if (lang.includes('en-sg')) return 'sg'
  if (lang.includes('en-us')) return 'us'
  if (/\b(fr|de|it|es|nl)\b/.test(lang)) return 'eu'

  return 'en'
}

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl

  // Skip Next.js internals, API routes, global admin console, and static files
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname === '/admin' ||
    pathname.startsWith('/admin/') ||
    pathname.startsWith('/campaign') ||
    pathname.startsWith('/mockups') ||
    pathname.startsWith('/uploads') ||
    pathname.startsWith('/media') ||
    pathname.startsWith('/images') ||
    /\.[a-zA-Z0-9]+$/.test(pathname)
  ) {
    return NextResponse.next()
  }

  const { region, cleanPath } = extractRegionFromPath(pathname)

  if (region) {
    // Strip accidental region prefix from global /admin routes (e.g. /bd/admin -> /admin)
    if (cleanPath === '/admin' || cleanPath.startsWith('/admin/')) {
      const cleanUrl = req.nextUrl.clone()
      cleanUrl.pathname = cleanPath
      return NextResponse.redirect(cleanUrl)
    }

    // Allow ?geo=xx to switch region even when already on a prefixed URL
    const geoParam = req.nextUrl.searchParams.get('geo')?.toLowerCase()
    if (geoParam && isRegionCode(geoParam) && geoParam !== region) {
      const nextUrl = req.nextUrl.clone()
      nextUrl.pathname = `/${geoParam}${cleanPath === '/' ? '' : cleanPath}`
      nextUrl.searchParams.delete('geo')
      const res = NextResponse.redirect(nextUrl)
      res.cookies.set('taiomei_region', geoParam, { path: '/', maxAge: 60 * 60 * 24 * 30 })
      return res
    }

    const rewriteUrl = req.nextUrl.clone()
    rewriteUrl.pathname = cleanPath
    const res = NextResponse.rewrite(rewriteUrl)
    res.cookies.set('taiomei_region', region, { path: '/', maxAge: 60 * 60 * 24 * 30 })
    res.headers.set('x-taiomei-region', region)
    return res
  }

  // No region prefix yet -> auto-shift URL to detected region
  const detected = detectRegionFromRequest(req)
  const redirectUrl = req.nextUrl.clone()
  redirectUrl.pathname = `/${detected}${pathname === '/' ? '' : pathname}`
  redirectUrl.searchParams.delete('geo')
  const res = NextResponse.redirect(redirectUrl)
  res.cookies.set('taiomei_region', detected, { path: '/', maxAge: 60 * 60 * 24 * 30 })
  return res
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
