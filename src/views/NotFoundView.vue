<script setup>
import { ArrowLeft } from '@lucide/vue'
</script>

<template>
  <div class="mx-auto max-w-3xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
    <p class="font-mono text-xs uppercase tracking-widest text-muted">404</p>
    <h1 class="mt-3 font-display text-5xl leading-none tracking-tight sm:text-6xl">
      Page not found<span class="text-accent">.</span>
    </h1>
    <p class="mt-4 max-w-xl text-base leading-7 text-muted">
      The page you requested does not exist or may have moved.
    </p>
    <RouterLink
      to="/"
      class="mt-8 inline-flex items-center gap-2 rounded-md bg-ink px-5 py-3 text-sm font-semibold text-paper transition-colors hover:bg-accent"
    >
      <ArrowLeft :size="17" /> Back to all PDF tools
    </RouterLink>
  </div>
</template>
