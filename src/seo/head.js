import {
  DEFAULT_OG_IMAGE,
  SEO_ROUTES,
  SITE_NAME,
  buildStructuredData,
  getCanonicalUrl,
} from '@/seo/routes'

function upsertMeta(selector, attributes) {
  let element = document.head.querySelector(selector)
  if (!element) {
    element = document.createElement('meta')
    document.head.appendChild(element)
  }
  for (const [key, value] of Object.entries(attributes)) {
    element.setAttribute(key, value)
  }
}

function upsertLink(rel, href) {
  let element = document.head.querySelector(`link[rel="${rel}"]`)
  if (!element) {
    element = document.createElement('link')
    element.setAttribute('rel', rel)
    document.head.appendChild(element)
  }
  element.setAttribute('href', href)
}

function updateJsonLd(schema) {
  const existing = document.head.querySelector('script[data-seo-ld]')
  if (!schema) {
    existing?.remove()
    return
  }
  const script = existing || document.createElement('script')
  script.type = 'application/ld+json'
  script.setAttribute('data-seo-ld', 'true')
  script.textContent = JSON.stringify(schema)
  if (!existing) document.head.appendChild(script)
}

export function applyRouteSeo(routeKey) {
  const meta = SEO_ROUTES[routeKey] || SEO_ROUTES.home
  const canonical = getCanonicalUrl(meta.path)

  document.title = meta.title

  upsertMeta('meta[name="description"]', { name: 'description', content: meta.description })
  upsertMeta('meta[name="robots"]', {
    name: 'robots',
    content: meta.noindex ? 'noindex, follow' : 'index, follow',
  })

  if (meta.noindex) {
    document.head.querySelector('link[rel="canonical"]')?.remove()
  } else {
    upsertLink('canonical', canonical)
  }

  upsertMeta('meta[property="og:type"]', { property: 'og:type', content: 'website' })
  upsertMeta('meta[property="og:site_name"]', { property: 'og:site_name', content: SITE_NAME })
  upsertMeta('meta[property="og:title"]', { property: 'og:title', content: meta.title })
  upsertMeta('meta[property="og:description"]', {
    property: 'og:description',
    content: meta.description,
  })
  upsertMeta('meta[property="og:url"]', { property: 'og:url', content: canonical })
  upsertMeta('meta[property="og:image"]', { property: 'og:image', content: DEFAULT_OG_IMAGE })
  upsertMeta('meta[property="og:image:alt"]', { property: 'og:image:alt', content: meta.title })

  upsertMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' })
  upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: meta.title })
  upsertMeta('meta[name="twitter:description"]', {
    name: 'twitter:description',
    content: meta.description,
  })
  upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: DEFAULT_OG_IMAGE })
  upsertMeta('meta[name="twitter:image:alt"]', { name: 'twitter:image:alt', content: meta.title })

  updateJsonLd(buildStructuredData(meta))
}
