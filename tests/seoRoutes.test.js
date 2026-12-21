import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  SEO_ROUTES,
  SITE_URL,
  STATIC_PAGES,
  TOOL_CATEGORIES,
  TOOL_LIST,
  buildStructuredData,
  getCanonicalUrl,
  getToolCategory,
} from '../src/seo/routes.js'

describe('SEO route registry and structured data', () => {
  it('builds canonical URLs without trailing slashes for subroutes', () => {
    assert.equal(getCanonicalUrl('/'), `${SITE_URL}/`)
    assert.equal(getCanonicalUrl('/split'), `${SITE_URL}/split`)
    assert.equal(getCanonicalUrl('compare'), `${SITE_URL}/compare`)
    assert.equal(getCanonicalUrl('/privacy'), `${SITE_URL}/privacy`)
  })

  it('assigns every tool to a category and has valid related links', () => {
    const categorized = TOOL_CATEGORIES.flatMap((category) => category.tools)
    assert.equal(categorized.length, TOOL_LIST.length)

    for (const tool of TOOL_LIST) {
      assert.ok(getToolCategory(tool.key), `missing category for ${tool.key}`)
      assert.ok(tool.title && tool.description, `missing title/description for ${tool.key}`)
      assert.ok(tool.steps?.length >= 3, `missing steps for ${tool.key}`)
      assert.ok(tool.faqs?.length >= 3, `missing faqs for ${tool.key}`)
      for (const rel of tool.related || []) {
        assert.ok(SEO_ROUTES[rel], `broken related link ${rel} on ${tool.key}`)
      }
    }
  })

  it('generates JSON-LD graphs for home, tools, and privacy and skips noindex routes', () => {
    const homeGraph = buildStructuredData(SEO_ROUTES.home)['@graph']
    const homeApp = homeGraph.find((node) => node['@type'] === 'WebApplication')
    assert.ok(homeGraph.some((node) => node['@type'] === 'WebSite'))
    assert.ok(homeGraph.some((node) => node['@type'] === 'ItemList'))
    assert.equal(homeApp?.isAccessibleForFree, true)
    assert.equal(homeApp?.featureList?.length, TOOL_LIST.length)

    const splitGraph = buildStructuredData(SEO_ROUTES.split)['@graph']
    assert.ok(splitGraph.some((node) => node['@type'] === 'WebApplication'))
    assert.ok(splitGraph.some((node) => node['@type'] === 'BreadcrumbList'))
    assert.ok(splitGraph.some((node) => node['@type'] === 'HowTo'))
    assert.ok(splitGraph.some((node) => node['@type'] === 'FAQPage'))

    assert.ok(STATIC_PAGES.some((page) => page.key === 'privacy'))
    const privacyGraph = buildStructuredData(SEO_ROUTES.privacy)['@graph']
    assert.ok(privacyGraph.some((node) => node['@type'] === 'WebPage'))
    assert.ok(privacyGraph.some((node) => node['@type'] === 'BreadcrumbList'))

    assert.equal(buildStructuredData(SEO_ROUTES['not-found']), null)
  })
})
