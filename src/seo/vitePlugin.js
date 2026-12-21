import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import {
  DEFAULT_OG_IMAGE,
  HOME_FAQS,
  SEO_ROUTES,
  SITE_NAME,
  SITE_URL,
  TOOL_LIST,
  buildStructuredData,
  getCanonicalUrl,
} from './routes.js'

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function escapeJsonLd(schema) {
  return JSON.stringify(schema).replace(/</g, '\\u003c')
}

function buildHeadTags(routeMeta) {
  const canonical = getCanonicalUrl(routeMeta.path)
  const schema = buildStructuredData(routeMeta)
  const lines = [
    `<title>${escapeHtml(routeMeta.title)}</title>`,
    `<meta name="description" content="${escapeHtml(routeMeta.description)}">`,
    `<meta name="robots" content="${routeMeta.noindex ? 'noindex, follow' : 'index, follow'}">`,
  ]

  if (!routeMeta.noindex) {
    lines.push(`<link rel="canonical" href="${escapeHtml(canonical)}">`)
  }

  lines.push(
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${escapeHtml(SITE_NAME)}">`,
    `<meta property="og:title" content="${escapeHtml(routeMeta.title)}">`,
    `<meta property="og:description" content="${escapeHtml(routeMeta.description)}">`,
    `<meta property="og:url" content="${escapeHtml(canonical)}">`,
    `<meta property="og:image" content="${escapeHtml(DEFAULT_OG_IMAGE)}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="${escapeHtml(routeMeta.title)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${escapeHtml(routeMeta.title)}">`,
    `<meta name="twitter:description" content="${escapeHtml(routeMeta.description)}">`,
    `<meta name="twitter:image" content="${escapeHtml(DEFAULT_OG_IMAGE)}">`,
  )

  if (schema) {
    lines.push(
      `<script type="application/ld+json" data-seo-ld="true">${escapeJsonLd(schema)}</script>`,
    )
  }

  return lines.join('\n    ')
}

function buildStaticBody(routeMeta) {
  const nav = TOOL_LIST.map(
    (tool) => `<a href="${escapeHtml(tool.path)}">${escapeHtml(tool.name)}</a>`,
  ).join(' ')

  if (routeMeta.key === 'home') {
    const tools = TOOL_LIST.map(
      (tool) =>
        `<li><a href="${escapeHtml(tool.path)}"><h2>${escapeHtml(tool.name)}</h2><p>${escapeHtml(tool.cardDescription)}</p></a></li>`,
    ).join('')
    const faqs = HOME_FAQS.map(
      (item) => `<dt>${escapeHtml(item.q)}</dt><dd>${escapeHtml(item.a)}</dd>`,
    ).join('')

    return `<header><a href="/">pdflab.</a><nav>${nav}</nav></header><main><h1>PDF tools that just work.</h1><p>${escapeHtml(routeMeta.description)}</p><ol>${tools}</ol><section><h2>Frequently asked questions</h2><dl>${faqs}</dl></section></main>`
  }

  if (routeMeta.noindex) {
    return `<header><a href="/">pdflab.</a></header><main><h1>Page not found.</h1><p>${escapeHtml(routeMeta.description)}</p><a href="/">Back to all PDF tools</a></main>`
  }

  const steps = (routeMeta.steps || []).map((step) => `<li>${escapeHtml(step)}</li>`).join('')
  const faqs = (routeMeta.faqs || [])
    .map((item) => `<dt>${escapeHtml(item.q)}</dt><dd>${escapeHtml(item.a)}</dd>`)
    .join('')
  const related = (routeMeta.related || [])
    .map((key) => SEO_ROUTES[key])
    .filter(Boolean)
    .map(
      (tool) =>
        `<li><a href="${escapeHtml(tool.path)}">${escapeHtml(tool.name)} — ${escapeHtml(tool.cardDescription)}</a></li>`,
    )
    .join('')

  return `<header><a href="/">pdflab.</a><nav>${nav}</nav></header><main><h1>${escapeHtml(routeMeta.heading || routeMeta.name)}</h1><p>${escapeHtml(routeMeta.intro || routeMeta.description)}</p><section><h2>How to use ${escapeHtml(routeMeta.name)}</h2><ol>${steps}</ol></section><section><h2>Frequently asked questions</h2><dl>${faqs}</dl></section><section><h2>Related PDF tools</h2><ul>${related}</ul></section></main>`
}

function renderRouteHtml(template, routeMeta) {
  const headTags = buildHeadTags(routeMeta)
  const staticBody = buildStaticBody(routeMeta)
  const withHead = template.replace(
    /<!-- SEO:START -->[\s\S]*?<!-- SEO:END -->/,
    `<!-- SEO:START -->\n    ${headTags}\n    <!-- SEO:END -->`,
  )
  return withHead.replace('<div id="app"></div>', `<div id="app">${staticBody}</div>`)
}

function buildSitemapXml() {
  const today = new Date().toISOString().slice(0, 10)
  const entries = [SEO_ROUTES.home, ...TOOL_LIST]
    .map(
      (route) => `  <url>
    <loc>${escapeHtml(getCanonicalUrl(route.path))}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${route.changefreq || 'monthly'}</changefreq>
    <priority>${route.priority || '0.8'}</priority>
  </url>`,
    )
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`
}

function collectAssetUrls(outDir) {
  const assetsDir = resolve(outDir, 'assets')
  if (!existsSync(assetsDir)) return []
  return readdirSync(assetsDir)
    .filter((file) => /\.(js|mjs|css|wasm|woff2?)$/i.test(file))
    .map((file) => `/assets/${file}`)
}

function buildServiceWorker(outDir) {
  const version = `pdflab-${Date.now().toString(36)}`
  const precacheUrls = [
    '/',
    '/index.html',
    '/favicon.svg',
    '/favicon.ico',
    '/apple-touch-icon.png',
    '/site.webmanifest',
    ...TOOL_LIST.map((tool) => tool.path),
    ...collectAssetUrls(outDir),
  ]

  return `const CACHE_NAME = ${JSON.stringify(version)}
const PRECACHE_URLS = ${JSON.stringify(precacheUrls)}
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  const isSameOrigin = url.origin === self.location.origin
  const isFont = FONT_HOSTS.includes(url.hostname)
  if (!isSameOrigin && !isFont) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone()
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
          }
          return response
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match('/index.html'))),
    )
    return
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached
      return fetch(request).then((response) => {
        if (response.ok && (isSameOrigin || isFont)) {
          const copy = response.clone()
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
        }
        return response
      })
    }),
  )
})
`
}

export function pdflabSeoPlugin() {
  let outDir = 'dist'

  return {
    name: 'pdflab-seo',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      const indexPath = resolve(outDir, 'index.html')
      const template = readFileSync(indexPath, 'utf-8')

      writeFileSync(indexPath, renderRouteHtml(template, SEO_ROUTES.home), 'utf-8')

      for (const tool of TOOL_LIST) {
        const target = resolve(outDir, `${tool.path.replace(/^\/+/, '')}.html`)
        mkdirSync(dirname(target), { recursive: true })
        writeFileSync(target, renderRouteHtml(template, tool), 'utf-8')
      }

      const notFoundPath = resolve(outDir, '404.html')
      writeFileSync(notFoundPath, renderRouteHtml(template, SEO_ROUTES['not-found']), 'utf-8')

      const sitemapPath = resolve(outDir, 'sitemap.xml')
      writeFileSync(sitemapPath, buildSitemapXml(), 'utf-8')

      const robotsPath = resolve(outDir, 'robots.txt')
      writeFileSync(
        robotsPath,
        `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`,
        'utf-8',
      )

      const swPath = resolve(outDir, 'sw.js')
      writeFileSync(swPath, buildServiceWorker(outDir), 'utf-8')
    },
  }
}
