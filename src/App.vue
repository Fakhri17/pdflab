<script setup>
import AppHeader from '@/components/layout/AppHeader.vue'
import CommandPalette from '@/components/shared/CommandPalette.vue'
import ContinueInTools from '@/components/shared/ContinueInTools.vue'
import { useHandoffStore } from '@/stores/useHandoffStore'

const handoff = useHandoffStore()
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

    <footer class="border-t border-ink">
      <div
        class="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 font-mono text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8"
      >
        <p>© 2026 pdflab — your files never leave your device.</p>
        <a
          href="mailto:fakhricoffe@gmail.com"
          class="w-fit underline decoration-line underline-offset-4 transition-colors hover:text-ink hover:decoration-accent"
        >
          fakhricoffe@gmail.com
        </a>
      </div>
    </footer>
  </div>
</template>
