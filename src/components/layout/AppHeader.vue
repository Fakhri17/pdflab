<script setup>
import { FileStack, Scissors } from '@lucide/vue'
</script>

<template>
  <header class="border-b border-slate-200/80 bg-white/80 backdrop-blur-xl">
    <div class="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
      <RouterLink to="/split" class="flex items-center gap-3 text-slate-950">
        <span
          class="grid size-10 place-items-center rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-200"
        >
          <FileStack :size="21" />
        </span>
        <span class="text-xl font-bold tracking-tight"
          >pdflab<span class="text-indigo-600">.</span></span
        >
      </RouterLink>
      <nav
        class="flex items-center gap-1 rounded-full bg-slate-100 p-1 text-sm font-medium text-slate-500"
      >
        <RouterLink
          to="/split"
          class="flex items-center gap-2 rounded-full px-4 py-2 transition hover:text-slate-900"
          active-class="bg-white text-indigo-700 shadow-sm"
        >
          <Scissors :size="16" /> Split PDF
        </RouterLink>
      </nav>
    </div>
  </header>
</template>
