<script setup>
import AppHeader from '@/components/layout/AppHeader.vue'
import CommandPalette from '@/components/shared/CommandPalette.vue'
import ContinueInTools from '@/components/shared/ContinueInTools.vue'
import { useHandoffStore } from '@/stores/useHandoffStore'
import { SEO_ROUTES, TOOL_CATEGORIES } from '@/seo/routes'

const handoff = useHandoffStore()
const footerGroups = TOOL_CATEGORIES.map((category) => ({
  label: category.label,
  items: category.tools.map((key) => SEO_ROUTES[key]).filter(Boolean),
}))
</script>

<template>
  <div
    class="flex min-h-screen flex-col bg-paper text-ink"
    :class="{ 'pb-44 sm:pb-32': handoff.hasOutput }"
  >
    <a
      href="#main-content"
      class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-[60] focus:rounded-md focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-paper focus:outline-2 focus:outline-offset-2 focus:outline-accent"
    >
      Skip to main content
    </a>

    <AppHeader />

    <main id="main-content" class="grow">
      <RouterView />
    </main>

    <CommandPalette />
    <ContinueInTools />

    <footer class="border-t border-ink bg-paper">
      <div class="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <nav aria-label="PDF tools directory" class="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5">
          <div v-for="group in footerGroups" :key="group.label">
            <p class="font-mono text-[11px] uppercase tracking-wider text-muted">
              {{ group.label }}
            </p>
            <ul class="mt-2.5 space-y-1.5 text-sm">
              <li v-for="tool in group.items" :key="tool.path">
                <RouterLink
                  :to="tool.path"
                  class="text-ink/80 transition-colors hover:text-accent"
                >
                  {{ tool.name }}
                </RouterLink>
              </li>
            </ul>
          </div>
        </nav>

        <div
          class="mt-8 flex flex-col gap-3 border-t border-line pt-6 font-mono text-xs text-muted sm:flex-row sm:items-center sm:justify-between"
        >
          <p>© 2026 pdflab — your files never leave your device.</p>
          <div class="flex flex-wrap items-center gap-4">
            <RouterLink
              to="/privacy"
              class="underline decoration-line underline-offset-4 transition-colors hover:text-ink hover:decoration-accent"
            >
              Privacy &amp; Security
            </RouterLink>
            <a
              href="mailto:fakhricoffe@gmail.com"
              class="underline decoration-line underline-offset-4 transition-colors hover:text-ink hover:decoration-accent"
            >
              fakhricoffe@gmail.com
            </a>
          </div>
        </div>
      </div>
    </footer>
  </div>
</template>
