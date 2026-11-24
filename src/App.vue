<script setup>
import AppHeader from '@/components/layout/AppHeader.vue'
</script>

<template>
  <div class="flex min-h-screen flex-col bg-paper text-ink">
    <AppHeader />

    <main class="grow">
      <RouterView />
    </main>

    <footer class="border-t border-ink">
      <div
        class="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 font-mono text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8"
      >
        <p>© 2026 pdflab — file kamu tetap di HP atau laptopmu.</p>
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
