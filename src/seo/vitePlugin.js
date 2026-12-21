import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import {
  DEFAULT_OG_IMAGE,
  HOME_FAQS,
  SEO_ROUTES,
  SITE_NAME,
  SITE_URL,
  STATIC_PAGES,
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
    `<meta name="twitter:image:alt" content="${escapeHtml(routeMeta.title)}">`,
  )

  if (schema) {
    lines.push(
      `<script type="application/ld+json" data-seo-ld="true">${escapeJsonLd(schema)}</script>`,
    )
  }

  return lines.join('\n    ')
}

function buildStaticShell(content) {
  const footerLinks = [
    ...TOOL_LIST.map(
      (tool) => `<a href="${escapeHtml(tool.path)}" class="hover:text-ink">${escapeHtml(tool.name)}</a>`,
    ),
    `<a href="/privacy" class="hover:text-ink">Privacy &amp; Security</a>`,
  ].join(' · ')

  return `<div class="flex min-h-screen flex-col bg-paper text-ink"><header class="border-b border-ink bg-paper"><div class="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8"><a href="/" class="font-display text-2xl leading-none text-ink">pdflab<span class="text-accent">.</span></a></div></header><main class="mx-auto w-full max-w-7xl grow px-4 py-12 sm:px-6 lg:px-8">${content}</main><footer class="border-t border-ink px-4 py-6 font-mono text-xs text-muted"><div class="mx-auto max-w-7xl space-y-2"><p>${footerLinks}</p><p>© 2026 pdflab — your files never leave your device.</p></div></footer></div>`
}

function buildStaticBody(routeMeta) {
  if (routeMeta.key === 'home') {
    const tools = TOOL_LIST.map(
      (tool) =>
        `<li class="border border-line bg-sheet p-5"><a href="${escapeHtml(tool.path)}"><h2 class="font-display text-2xl text-ink">${escapeHtml(tool.name)}</h2><p class="mt-2 text-xs text-muted">${escapeHtml(tool.cardDescription)}</p></a></li>`,
    ).join('')
    const faqs = HOME_FAQS.map(
      (item) =>
        `<div class="py-3"><dt class="text-sm font-semibold text-ink">${escapeHtml(item.q)}</dt><dd class="mt-1 text-sm text-muted">${escapeHtml(item.a)}</dd></div>`,
    ).join('')

    return buildStaticShell(
      `<h1 class="font-display text-5xl leading-tight text-ink sm:text-7xl">PDF tools that just work<span class="text-accent">.</span></h1><p class="mt-4 max-w-xl text-base text-muted">${escapeHtml(routeMeta.description)}</p><ol class="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">${tools}</ol><section class="mt-14 border-t border-line pt-10"><h2 class="font-display text-3xl text-ink">Frequently asked questions</h2><dl class="mt-4 divide-y divide-line">${faqs}</dl></section>`,
    )
  }

  if (routeMeta.key === 'privacy') {
    return buildStaticShell(
      `<article class="mx-auto max-w-3xl"><h1 class="font-display text-5xl text-ink">Privacy &amp; Security<span class="text-accent">.</span></h1><p class="mt-4 text-base text-muted">${escapeHtml(routeMeta.description)}</p><p class="mt-6 text-sm text-ink/80">All PDF processing runs locally in your browser via JavaScript and WebAssembly. Your files never leave your device.</p><a href="/" class="mt-8 inline-block text-sm font-semibold text-ink underline">Back to all PDF tools</a></article>`,
    )
  }

  if (routeMeta.noindex) {
    return buildStaticShell(
      `<div class="mx-auto max-w-3xl"><h1 class="font-display text-5xl text-ink">Page not found<span class="text-accent">.</span></h1><p class="mt-4 text-base text-muted">${escapeHtml(routeMeta.description)}</p><a href="/" class="mt-6 inline-block text-sm font-semibold text-ink underline">Back to all PDF tools</a></div>`,
    )
  }

  const steps = (routeMeta.steps || [])
    .map((step) => `<li class="py-2 text-sm text-ink/85">${escapeHtml(step)}</li>`)
    .join('')
  const faqs = (routeMeta.faqs || [])
    .map(
      (item) =>
        `<div class="py-3"><dt class="text-sm font-semibold text-ink">${escapeHtml(item.q)}</dt><dd class="mt-1 text-sm text-muted">${escapeHtml(item.a)}</dd></div>`,
    )
    .join('')
  const related = (routeMeta.related || [])
    .map((key) => SEO_ROUTES[key])
    .filter(Boolean)
    .map(
      (tool) =>
        `<li><a href="${escapeHtml(tool.path)}" class="underline">${escapeHtml(tool.name)}</a> — ${escapeHtml(tool.cardDescription)}</li>`,
    )
    .join('')

  return buildStaticShell(
    `<div class="mx-auto max-w-3xl"><h1 class="font-display text-5xl text-ink">${escapeHtml(routeMeta.heading || routeMeta.name)}<span class="text-accent">.</span></h1><p class="mt-4 text-base text-muted">${escapeHtml(routeMeta.intro || routeMeta.description)}</p><section class="mt-12 border-t border-line pt-8"><h2 class="font-display text-3xl text-ink">How to use ${escapeHtml(routeMeta.name)}</h2><ol class="mt-4 list-decimal pl-5">${steps}</ol></section><section class="mt-10 border-t border-line pt-8"><h2 class="font-display text-3xl text-ink">Frequently asked questions</h2><dl class="mt-4 divide-y divide-line">${faqs}</dl></section><section class="mt-10 border-t border-line pt-8"><h2 class="font-display text-3xl text-ink">Related PDF tools</h2><ul class="mt-4 space-y-2 text-sm text-muted">${related}</ul></section></div>`,
  )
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
  const entries = [SEO_ROUTES.home, ...TOOL_LIST, ...STATIC_PAGES]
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

function collectEntryAssetUrls(template) {
  const matches = new Set()
  const pattern = /(?:src|href)="(\/assets\/[^"]+)"/g
  let match = pattern.exec(template)
  while (match) {
    matches.add(match[1])
    match = pattern.exec(template)
  }
  return [...matches]
}

function buildServiceWorker(template) {
  const version = `pdflab-${Date.now().toString(36)}`
  const precacheUrls = [
    '/',
    '/index.html',
    '/favicon.svg',
    '/favicon.ico',
    '/apple-touch-icon.png',
    '/site.webmanifest',
    ...collectEntryAssetUrls(template),
  ]

  return `const CACHE_NAME = ${JSON.stringify(version)}
const PRECACHE_URLS = ${JSON.stringify(precacheUrls)}
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)),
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

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting()
  }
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

      for (const route of [...TOOL_LIST, ...STATIC_PAGES]) {
        const target = resolve(outDir, `${route.path.replace(/^\/+/, '')}.html`)
        mkdirSync(dirname(target), { recursive: true })
        writeFileSync(target, renderRouteHtml(template, route), 'utf-8')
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
      writeFileSync(swPath, buildServiceWorker(template), 'utf-8')
    },
  }
}
